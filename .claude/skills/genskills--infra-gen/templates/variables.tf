# =============================================================================
# Input variables. Every environment-specific value lives here - never
# hardcode regions, sizes, CIDRs, or account IDs in resources.
# Add type constraints and validation so bad input fails at `plan`, not `apply`.
# =============================================================================

variable "project" {
  description = "Project name, used as a prefix for all resource names and tags."
  type        = string

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{1,30}$", var.project))
    error_message = "project must be lowercase alphanumeric/hyphen, 2-31 chars, starting with a letter."
  }
}

variable "environment" {
  description = "Deployment environment (drives sizing and naming)."
  type        = string

  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "environment must be one of: dev, staging, prod."
  }
}

variable "region" {
  description = "Cloud region to deploy into."
  type        = string
  default     = "us-east-1"
}

variable "tags" {
  description = "Additional tags merged into the module's canonical tag set."
  type        = map(string)
  default     = {}
}

# --- Example sizing input, overridden per environment via *.tfvars -----------
variable "instance_count" {
  description = "Number of compute instances/tasks."
  type        = number
  default     = 1

  validation {
    condition     = var.instance_count >= 1 && var.instance_count <= 10
    error_message = "instance_count must be between 1 and 10."
  }
}
