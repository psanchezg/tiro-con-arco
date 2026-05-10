variable "project_id" {
  description = "ID del proyecto Firebase existente (creado en console.firebase.google.com)"
  type        = string
  # Ejemplo: "tiro-con-arco-abc123"
}

variable "app_name" {
  description = "Nombre visible de la app Firebase"
  type        = string
  default     = "Tiro con Arco"
}

variable "firestore_location" {
  description = "Región de Firestore"
  type        = string
  default     = "europe-west1"
}
