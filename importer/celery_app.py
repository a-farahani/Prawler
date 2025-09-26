from celery import Celery
from celery.schedules import crontab
import os

BROKER = os.environ.get('CELERY_BROKER_URL', 'redis://redis:6379/0')
RESULT_BACKEND = os.environ.get('CELERY_RESULT_BACKEND', BROKER)
CRON_HOUR = int(os.environ.get('IMPORT_CRON_HOUR', '20'))
CRON_MINUTE = int(os.environ.get('IMPORT_CRON_MINUTE', '39'))
TIMEZONE = os.environ.get('TIMEZONE', 'Asia/Tehran')

app = Celery('celery_app', broker=BROKER)
app.conf.update(
    enable_utc=False,
    timezone=TIMEZONE,
    result_backend=RESULT_BACKEND,
    beat_schedule={
        'import-products-every-day': {
            'task': 'tasks.import_products',
            'schedule': crontab(hour=CRON_HOUR, minute=CRON_MINUTE),
            'args': (os.environ.get('IMPORT_PRODUCTS_PATH', '/app/products/products.json'),),
        },
    },
    include=['tasks'],
)
