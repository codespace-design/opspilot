import logging
from datetime import timedelta
import numpy as np
from django.utils import timezone
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

from apps.monitoring.models import MetricSnapshot
from .models import AnomalyEvent, AnomalyModel

logger = logging.getLogger(__name__)

FEATURE_METRICS = [
    'cpu_utilization_pct',
    'memory_utilization_pct',
    'disk_utilization_pct',
    'network_rx_bps',
    'network_tx_bps',
]

PERCENT_METRICS = {
    'cpu_utilization_pct',
    'memory_utilization_pct',
    'disk_utilization_pct',
}

METRIC_DISPLAY_LABELS = {
    'cpu_utilization_pct': 'CPU utilization (%)',
    'memory_utilization_pct': 'Memory utilization (%)',
    'disk_utilization_pct': 'Disk utilization (%)',
    'network_rx_bps': 'Network inbound (B/s)',
    'network_tx_bps': 'Network outbound (B/s)',
}


def _compute_baseline_stats(matrix: np.ndarray) -> dict:
    """Calculate expected lower/upper bounds per telemetry feature."""
    stats = {}
    for idx, metric in enumerate(FEATURE_METRICS):
        col = matrix[:, idx]
        mean_val = float(np.mean(col))
        std_val = float(np.std(col))
        min_spread = 3.0 if metric in PERCENT_METRICS else max(1024.0, mean_val * 0.25)
        effective_std = max(std_val, min_spread)
        low = mean_val - 2.0 * effective_std
        high = mean_val + 2.0 * effective_std
        if metric in PERCENT_METRICS:
            low = max(0.0, low)
            high = min(100.0, high)
        else:
            low = max(0.0, low)
        stats[metric] = {
            'mean': round(mean_val, 2),
            'std': round(std_val, 2),
            'min': round(float(np.min(col)), 2),
            'max': round(float(np.max(col)), 2),
            'expected_min': round(low, 2),
            'expected_max': round(high, 2),
        }
    return stats


def _pick_drifting_metric(latest_row: np.ndarray, baseline_stats: dict) -> tuple[str, float, float, float]:
    """Identify the telemetry dimension furthest from its baseline range."""
    best_metric = FEATURE_METRICS[0]
    best_z = -1.0
    best_val = float(latest_row[0])
    best_min = baseline_stats[best_metric]['expected_min']
    best_max = baseline_stats[best_metric]['expected_max']

    for idx, metric in enumerate(FEATURE_METRICS):
        val = float(latest_row[idx])
        st = baseline_stats[metric]
        min_spread = 3.0 if metric in PERCENT_METRICS else max(1024.0, st['mean'] * 0.25)
        denom = max(st['std'], min_spread)
        z = abs(val - st['mean']) / denom
        if z > best_z:
            best_z = z
            best_metric = metric
            best_val = val
            best_min = st['expected_min']
            best_max = st['expected_max']

    return best_metric, best_val, best_min, best_max


def _classify_severity(score: float, metric_name: str, detected_value: float, exp_max: float) -> str:
    if score <= -0.18 or (metric_name in PERCENT_METRICS and detected_value >= max(88.0, exp_max + 8.0)):
        return AnomalyEvent.Severity.CRITICAL
    if score < 0.0 or detected_value > exp_max:
        return AnomalyEvent.Severity.WARNING
    return AnomalyEvent.Severity.INFO


def train_and_detect_anomalies(
    source_label: str | None = None,
    lookback_hours: int = 24,
    contamination: float = 0.08,
    n_estimators: int = 100,
) -> dict:
    """Train Scikit-learn IsolationForest on MetricSnapshot history and flag anomalous samples."""
    since = timezone.now() - timedelta(hours=lookback_hours)
    qs = MetricSnapshot.objects.filter(timestamp__gte=since).select_related('resource').order_by('timestamp')
    if source_label:
        qs = qs.filter(source_label=source_label)

    snapshots = list(qs)
    if not snapshots:
        return {
            'scanned_sources': 0,
            'sample_count': 0,
            'events_created': 0,
            'model': None,
            'results': [],
        }

    # Group snapshots by telemetry source
    grouped: dict[str, list[MetricSnapshot]] = {}
    for snap in snapshots:
        grouped.setdefault(snap.source_label, []).append(snap)

    all_matrix = np.array(
        [[getattr(s, m, 0.0) or 0.0 for m in FEATURE_METRICS] for s in snapshots],
        dtype=float,
    )
    global_stats = _compute_baseline_stats(all_matrix)

    model_record, _ = AnomalyModel.objects.update_or_create(
        name='isolation_forest_telemetry_v1',
        defaults={
            'algorithm': 'IsolationForest',
            'sample_count': len(snapshots),
            'is_active': True,
            'parameters': {
                'contamination': contamination,
                'n_estimators': n_estimators,
                'lookback_hours': lookback_hours,
                'features': FEATURE_METRICS,
                'baseline_stats': global_stats,
            },
        },
    )

    dedupe_window = timezone.now() - timedelta(minutes=3)
    events_created = 0
    results = []

    for src, src_snaps in grouped.items():
        latest_snap = src_snaps[-1]
        train_snaps = src_snaps[:-1] if len(src_snaps) > 10 else src_snaps
        matrix = np.array(
            [[getattr(s, m, 0.0) or 0.0 for m in FEATURE_METRICS] for s in train_snaps],
            dtype=float,
        )
        src_stats = _compute_baseline_stats(matrix)
        latest_vec = np.array(
            [[getattr(latest_snap, m, 0.0) or 0.0 for m in FEATURE_METRICS]],
            dtype=float,
        )

        # Fit StandardScaler + IsolationForest when sufficient samples exist
        if len(matrix) >= 8:
            scaler = StandardScaler()
            scaled_train = scaler.fit_transform(matrix)
            scaled_latest = scaler.transform(latest_vec)

            clf = IsolationForest(
                n_estimators=n_estimators,
                contamination=contamination,
                random_state=42,
            )
            clf.fit(scaled_train)
            raw_score = float(clf.decision_function(scaled_latest)[0])
            prediction = int(clf.predict(scaled_latest)[0])
            norm_score = round(max(-1.0, min(1.0, raw_score)), 4)
            is_outlier = prediction == -1 or raw_score < 0.0
        else:
            # Cold-start z-score fallback until 8 snapshots accumulate
            metric_tmp, val_tmp, exp_min_tmp, exp_max_tmp = _pick_drifting_metric(latest_vec[0], src_stats)
            is_outlier = val_tmp > exp_max_tmp or val_tmp < exp_min_tmp
            norm_score = -0.12 if is_outlier else 0.18

        drift_metric, drift_val, exp_min, exp_max = _pick_drifting_metric(latest_vec[0], src_stats)
        entry = {
            'source_label': src,
            'sample_count': len(src_snaps),
            'anomaly_score': norm_score,
            'is_outlier': is_outlier,
            'metric_name': drift_metric,
            'detected_value': round(drift_val, 2),
            'expected_range': [exp_min, exp_max],
        }
        results.append(entry)

        if is_outlier:
            recent_exists = AnomalyEvent.objects.filter(
                source_label=src,
                metric_name=drift_metric,
                detected_at__gte=dedupe_window,
            ).exists()
            if not recent_exists:
                severity = _classify_severity(norm_score, drift_metric, drift_val, exp_max)
                label = METRIC_DISPLAY_LABELS.get(drift_metric, drift_metric)
                summary = (
                    f"{label} observed at {drift_val:.2f} outside expected baseline "
                    f"[{exp_min:.2f}, {exp_max:.2f}] (score {norm_score:+.3f})"
                )
                AnomalyEvent.objects.create(
                    model=model_record,
                    resource=latest_snap.resource,
                    source_label=src,
                    metric_name=drift_metric,
                    anomaly_score=norm_score,
                    detected_value=round(drift_val, 2),
                    expected_range_min=exp_min,
                    expected_range_max=exp_max,
                    severity=severity,
                    summary=summary,
                )
                events_created += 1

    return {
        'scanned_sources': len(grouped),
        'sample_count': len(snapshots),
        'events_created': events_created,
        'model': {
            'id': model_record.id,
            'name': model_record.name,
            'algorithm': model_record.algorithm,
            'sample_count': model_record.sample_count,
            'trained_at': model_record.trained_at.isoformat(),
        },
        'results': results,
    }


def get_anomaly_summary() -> dict:
    """Return high-level anomaly counters and latest trained model metadata."""
    unacked_qs = AnomalyEvent.objects.filter(is_acknowledged=False)
    latest_model = AnomalyModel.objects.filter(is_active=True).first()
    return {
        'total_events': AnomalyEvent.objects.count(),
        'unacknowledged': unacked_qs.count(),
        'critical': unacked_qs.filter(severity=AnomalyEvent.Severity.CRITICAL).count(),
        'warning': unacked_qs.filter(severity=AnomalyEvent.Severity.WARNING).count(),
        'info': unacked_qs.filter(severity=AnomalyEvent.Severity.INFO).count(),
        'latest_model': {
            'id': latest_model.id,
            'name': latest_model.name,
            'algorithm': latest_model.algorithm,
            'sample_count': latest_model.sample_count,
            'trained_at': latest_model.trained_at.isoformat(),
            'baseline_stats': (latest_model.parameters or {}).get('baseline_stats', {}),
        } if latest_model else None,
    }
