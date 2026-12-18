FROM python:3.11-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
RUN python -m app.sinapi_reserva

ARG APP_GIT_COMMIT=desconhecido
ENV APP_GIT_COMMIT=${APP_GIT_COMMIT}
EXPOSE 8000
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
