from celery import Celery
from celery.schedules import crontab

app = Celery("celery_app", broker="redis://redis:6379/0")
app.conf.update(
    enable_utc=False,
    timezone="Asia/Tehran",
    result_backend="redis://redis:6379/0",
    beat_schedule={
        "import-products-every-day": {
            "task": "tasks.import_products",
            "schedule": crontab(hour=20, minute=39),
            "args": ("/app/products/products.json",),
        },
    },
    include=["tasks"],
)
