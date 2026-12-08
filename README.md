# AFL-2 Microservice Development

Aplikasi web sederhana untuk **Register**, **Login**, dan **Dashboard** menggunakan **Fastify**, **PostgreSQL**, **Nginx** (Load Balancer), dan **Docker Compose**.

## Arsitektur

- `web1` & `web2`: Dua instance aplikasi Fastify (dibangun dengan `Dockerfile`) yang terhubung ke database PostgreSQL.
- `db`: Container PostgreSQL (`postgres:16-alpine`) dengan persistent volume `pgdata`.
- `nginx`: Load balancer (`nginx:alpine`) yang mendistribusikan request secara round-robin ke `web1` dan `web2` pada port `8080`.
- `app-network`: Bridge network untuk komunikasi antar-container.

## Cara Menjalankan

```bash
docker compose up --build -d
```

Buka browser dan akses:
- `http://localhost:8080/register` - Halaman registrasi (`username`, `password`, `confirm_password`)
- `http://localhost:8080/login` - Halaman login (`username`, `password`)
- `http://localhost:8080/dashboard` - Halaman dashboard (menampilkan username yang login dan container instance)

Untuk menghentikan:

```bash
docker compose down
```
