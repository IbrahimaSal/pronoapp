#!/bin/bash
set -euo pipefail

# Log everything
exec > >(tee /var/log/user-data.log) 2>&1
echo "=== user-data start: $(date) ==="

# --- Install Docker ---
dnf update -y
dnf install -y docker
systemctl enable docker
systemctl start docker
usermod -aG docker ec2-user

# --- ECR login helper script ---
cat > /home/ec2-user/ecr-login.sh << 'SCRIPT'
#!/bin/bash
aws ecr get-login-password --region ${aws_region} | docker login --username AWS --password-stdin ${ecr_registry}
SCRIPT
chmod +x /home/ec2-user/ecr-login.sh

# --- Deploy script ---
cat > /home/ec2-user/deploy.sh << 'SCRIPT'
#!/bin/bash
set -euo pipefail

ECR_URL="${ecr_url}"
CONTAINER_NAME="pronoapp-api"
IMAGE_TAG="$${1:-latest}"

echo "=== Deploying $$ECR_URL:$$IMAGE_TAG ==="

# Login to ECR
echo "Logging in to ECR..."
/home/ec2-user/ecr-login.sh

# Pull latest image
echo "Pulling image..."
docker pull "$$ECR_URL:$$IMAGE_TAG"

# Stop existing container (if any)
if docker ps -a --format '{{.Names}}' | grep -q "^$$CONTAINER_NAME$$"; then
  echo "Stopping existing container..."
  docker stop "$$CONTAINER_NAME" 2>/dev/null || true
  docker rm "$$CONTAINER_NAME" 2>/dev/null || true
fi

# Run new container
echo "Starting container..."
docker run -d \
  --name "$$CONTAINER_NAME" \
  --restart unless-stopped \
  --env-file /home/ec2-user/.env \
  -p 3000:3000 \
  "$$ECR_URL:$$IMAGE_TAG"

# Cleanup old images
docker image prune -f

echo "=== Deploy complete ==="
echo "Health check: curl http://localhost:3000/api/auth/me"
docker logs -f "$$CONTAINER_NAME" &
sleep 5
kill %1 2>/dev/null || true
SCRIPT
chmod +x /home/ec2-user/deploy.sh

# --- Create placeholder .env ---
cat > /home/ec2-user/.env << 'ENV'
# PronoApp API Environment
# Fill in your values before running deploy.sh

DATABASE_URL=
JWT_SECRET=
JWT_EXPIRATION=1h
JWT_REFRESH_SECRET=
JWT_REFRESH_EXPIRATION=7d
PORT=3000
NODE_ENV=production
ENV

# Fix ownership
chown -R ec2-user:ec2-user /home/ec2-user/

echo "=== user-data complete: $(date) ==="
