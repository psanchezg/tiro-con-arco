# Configuración de Firebase para el SDK JavaScript (camelCase)
output "firebase_config" {
  description = "Configuración Firebase para inicializar la app en el frontend"
  value = {
    apiKey            = data.google_firebase_web_app_config.app.api_key
    authDomain        = data.google_firebase_web_app_config.app.auth_domain
    projectId         = data.google_project.project.project_id
    storageBucket     = data.google_firebase_web_app_config.app.storage_bucket
    messagingSenderId = data.google_firebase_web_app_config.app.messaging_sender_id
    appId             = google_firebase_web_app.app.app_id
  }
}

output "firebase_config_json" {
  description = "Configuración en JSON (camelCase para Firebase SDK)"
  value = jsonencode({
    apiKey            = data.google_firebase_web_app_config.app.api_key
    authDomain        = data.google_firebase_web_app_config.app.auth_domain
    projectId         = data.google_project.project.project_id
    storageBucket     = data.google_firebase_web_app_config.app.storage_bucket
    messagingSenderId = data.google_firebase_web_app_config.app.messaging_sender_id
    appId             = google_firebase_web_app.app.app_id
  })
}

output "project_id" {
  value = data.google_project.project.project_id
}

output "web_app_id" {
  value = google_firebase_web_app.app.app_id
}

