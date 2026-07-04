# =============================================================================
# Remote state backend with locking.
#
# Why remote + locked state:
#   - State holds resource IDs and (sometimes) secrets - never commit it.
#   - Locking prevents two `apply`s from corrupting state concurrently.
#   - Versioned + encrypted bucket gives recovery and audit.
#
# Backend config cannot use variables. Either hardcode per-repo values below,
# or leave them out and pass via:  terraform init -backend-config=backend.hcl
# =============================================================================

terraform {
  backend "s3" {
    bucket         = "ORG-terraform-state"        # versioned + SSE-encrypted bucket
    key            = "PROJECT/ENV/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "terraform-locks"            # PK: LockID (string) - state locking
    encrypt        = true
  }
}

# ---------------------------------------------------------------------------
# Alternatives (swap the block above):
#
#   GCS (Google Cloud) - native locking, no separate lock table:
#     backend "gcs" {
#       bucket = "ORG-terraform-state"
#       prefix = "PROJECT/ENV"
#     }
#
#   azurerm (Azure) - locking via blob lease:
#     backend "azurerm" {
#       resource_group_name  = "tfstate-rg"
#       storage_account_name = "orgtfstate"
#       container_name       = "tfstate"
#       key                  = "PROJECT/ENV.terraform.tfstate"
#     }
#
#   Terraform Cloud / HCP - managed state, locking, and run history:
#     cloud {
#       organization = "ORG"
#       workspaces { name = "PROJECT-ENV" }
#     }
# ---------------------------------------------------------------------------
