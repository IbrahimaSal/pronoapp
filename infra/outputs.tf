output "elastic_ip" {
  description = "Public IP of the EC2 instance"
  value       = aws_eip.app.public_ip
}

output "ecr_repository_url" {
  description = "ECR repository URL"
  value       = aws_ecr_repository.api.repository_url
}

output "ecr_data_service_repository_url" {
  description = "ECR repository URL (data-service)"
  value       = aws_ecr_repository.data_service.repository_url
}

output "ecr_web_repository_url" {
  description = "ECR repository URL (web)"
  value       = aws_ecr_repository.web.repository_url
}

output "ecr_registry" {
  description = "ECR registry URL (for docker login)"
  value       = split("/", aws_ecr_repository.api.repository_url)[0]
}

output "instance_id" {
  description = "EC2 instance ID"
  value       = aws_instance.app.id
}

output "ssh_command" {
  description = "SSH command to connect to the instance"
  value       = "ssh -i ~/.ssh/pronoapp-key ec2-user@${aws_eip.app.public_ip}"
}

output "api_url" {
  description = "API base URL"
  value       = "https://api.${var.domain}/api"
}

output "ecr_login_command" {
  description = "Command to login to ECR from your Mac"
  value       = "aws ecr get-login-password --region ${var.aws_region} | docker login --username AWS --password-stdin ${split("/", aws_ecr_repository.api.repository_url)[0]}"
}

output "docker_push_commands" {
  description = "Commands to build and push Docker image to ECR"
  value       = <<-EOT
    # From project root:
    docker build --platform linux/amd64 -t ${aws_ecr_repository.api.repository_url}:latest -f api/Dockerfile .
    docker push ${aws_ecr_repository.api.repository_url}:latest
    docker build --platform linux/amd64 -t ${aws_ecr_repository.data_service.repository_url}:latest -f data-service/Dockerfile .
    docker push ${aws_ecr_repository.data_service.repository_url}:latest
  EOT
}

output "github_deploy_role_arn" {
  description = "IAM role assumed by the deploy workflows through GitHub OIDC"
  value       = aws_iam_role.github_deploy.arn
}
