FROM python:3.13.7-alpine3.22

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

RUN mkdir -p /var/lib/celery \
	&& chown -R appuser:appgroup /app \
	&& chown -R appuser:appgroup /var/lib/celery

USER appuser

CMD ["celery", "-A", "celery_app", "worker", "--loglevel=info", "--beat", "--schedule", "/var/lib/celery/celerybeat-schedule", "--pidfile="]
