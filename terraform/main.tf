terraform {
  required_version = ">= 1.5"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = ">= 6.0"
    }
    google-beta = {
      source  = "hashicorp/google-beta"
      version = ">= 6.0"
    }
  }
}

# Proyecto existente (creado gratis en console.firebase.google.com)
data "google_project" "project" {
  project_id = var.project_id
}

# APIs necesarias
resource "google_project_service" "firebase" {
  project = data.google_project.project.project_id
  service = "firebase.googleapis.com"
}

resource "google_project_service" "firestore" {
  project = data.google_project.project.project_id
  service = "firestore.googleapis.com"
}

resource "google_project_service" "identitytoolkit" {
  project = data.google_project.project.project_id
  service = "identitytoolkit.googleapis.com"
}

# Firebase
resource "google_firebase_project" "default" {
  provider = google-beta
  project  = data.google_project.project.project_id

  depends_on = [google_project_service.firebase]
}

# Firestore en modo nativo
resource "google_firestore_database" "database" {
  provider = google-beta
  project  = data.google_project.project.project_id

  name        = "(default)"
  location_id = var.firestore_location
  type        = "FIRESTORE_NATIVE"

  depends_on = [google_firebase_project.default]
}

# App Web de Firebase
resource "google_firebase_web_app" "app" {
  provider     = google-beta
  project      = data.google_project.project.project_id
  display_name = var.app_name

  depends_on = [google_firebase_project.default]
}

# Obtener configuración de la app web
data "google_firebase_web_app_config" "app" {
  provider   = google-beta
  project    = data.google_project.project.project_id
  web_app_id = google_firebase_web_app.app.app_id
}

# Auth anónima se habilita tras deploy con CLI o desde consola Firebase:
#   gcloud alpha firebase auth providers update anonymous --project=PROJECT_ID --enable
