# =============================================================================
# Outputs. Expose only what callers (root module, other modules, CI) need:
# identifiers, ARNs, endpoints, connection hints. Mark secrets as sensitive
# so they are redacted from plan/apply logs and state diffs.
# =============================================================================

output "bucket_name" {
  description = "Name of the created S3 bucket."
  value       = aws_s3_bucket.this.id
}

output "bucket_arn" {
  description = "ARN of the created S3 bucket."
  value       = aws_s3_bucket.this.arn
}

output "tags" {
  description = "Canonical tag set applied to module resources."
  value       = local.tags
}

# --- Example sensitive output (redacted in logs) ----------------------------
# output "db_connection_string" {
#   description = "Database connection string."
#   value       = "postgres://${aws_db_instance.this.username}@${aws_db_instance.this.endpoint}/${aws_db_instance.this.db_name}"
#   sensitive   = true
# }
