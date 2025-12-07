# Lab Report Calculator - Deployment

This directory contains the Docker Compose configuration for deploying the Lab Report Calculator with Apache SSL proxy and Vite.

## Architecture

- **Apache**: Serves as a reverse proxy with SSL termination
- **Vite**: Runs the production build of the React application

## Prerequisites

1. Docker and Docker Compose installed
2. SSL certificates at `/etc/letsencrypt/live/ivoplaninic.net/`
3. DNS record for `labreport.ivoplaninic.net` pointing to your server

## Deployment

### 1. Build and start the services

From the project root directory:

```bash
cd /home/ivo/projects/lab_report_calculator
docker-compose up -d --build
```

### 2. View logs

```bash
docker-compose logs -f
```

### 3. Stop the services

```bash
docker-compose down
```

## Configuration

### Apache Configuration

- **Main config**: `backend/apache/httpd.conf`
- **Virtual host**: `backend/apache/vhost.conf`

### SSL Certificates

The setup expects certificates at:
- Certificate: `/etc/letsencrypt/live/ivoplaninic.net/fullchain.pem`
- Private Key: `/etc/letsencrypt/live/ivoplaninic.net/privkey.pem`

### Ports

- **80**: HTTP (redirects to HTTPS)
- **443**: HTTPS (SSL)

## Updating the Application

To rebuild and deploy changes:

```bash
docker-compose down
docker-compose up -d --build
```

## Troubleshooting

### Check Apache logs
```bash
docker-compose exec apache tail -f /usr/local/apache2/logs/labreport_error.log
```

### Check Vite container
```bash
docker-compose logs vite
```

### Verify SSL certificates
```bash
ls -la /etc/letsencrypt/live/ivoplaninic.net/
```
