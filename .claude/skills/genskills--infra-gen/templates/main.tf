# =============================================================================
# Module: <module-name>
# Terraform/OpenTofu module skeleton. Wire resources here; expose nothing
# to callers except through variables.tf (inputs) and outputs.tf (outputs).
# =============================================================================

terraform {
  required_version = ">= 1.6.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

# ---------------------------------------------------------------------------
# Locals: derived values, normalization, and the canonical tag set.
# Every resource that supports tags must merge in local.tags.
# ---------------------------------------------------------------------------
locals {
  name_prefix = "${var.project}-${var.environment}"

  tags = merge(
    {
      Project     = var.project
      Environment = var.environment
      ManagedBy   = "terraform"
      Module      = "<module-name>"
    },
    var.tags,
  )
}

# ---------------------------------------------------------------------------
# Resources
# - Declarative: describe desired state, never imperative steps.
# - Idempotent: re-applying with no input change is a no-op.
# - Least privilege: scope IAM/network rules to exactly what is needed.
# - Encrypt at rest and in transit by default.
# ---------------------------------------------------------------------------

# Example: an S3 bucket with encryption, versioning, and public access blocked.
resource "aws_s3_bucket" "this" {
  bucket = "${local.name_prefix}-assets"
  tags   = local.tags
}

resource "aws_s3_bucket_versioning" "this" {
  bucket = aws_s3_bucket.this.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "this" {
  bucket = aws_s3_bucket.this.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "aws:kms"
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_public_access_block" "this" {
  bucket                  = aws_s3_bucket.this.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
