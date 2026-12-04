from celery import shared_task
from .services import train_and_detect_anomalies


@shared_task(name="apps.anomaly.tasks.run_anomaly_detection")
def run_anomaly_detection():
    """Periodic Celery task fitting Isolation Forest over MetricSnapshots and flagging outliers."""
    return train_and_detect_anomalies()
