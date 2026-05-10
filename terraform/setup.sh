#!/bin/bash
set -euo pipefail

echo "=== Tiro con Arco - Despliegue Firebase (gratuito) ==="
echo ""

# 1. Verificar prerequisitos
command -v terraform >/dev/null 2>&1 || { echo "❌ Necesitas instalar terraform"; exit 1; }
command -v gcloud >/dev/null 2>&1 || { echo "❌ Necesitas instalar gcloud CLI"; exit 1; }

# 2. Verificar terraform.tfvars
if [ ! -f terraform.tfvars ]; then
  echo "❌ Falta terraform.tfvars"
  echo "   cp terraform.tfvars.example terraform.tfvars"
  echo ""
  echo "   También necesitas un proyecto Firebase (gratis, sin billing):"
  echo "   1. Ve a https://console.firebase.google.com"
  echo "   2. Crea un proyecto nuevo (plan Spark = gratuito)"
  echo "   3. Pon el project_id en terraform.tfvars"
  exit 1
fi

# 3. Login en Google Cloud
if ! gcloud auth application-default print-access-token &>/dev/null; then
  echo "🔐 Inicia sesión en Google Cloud..."
  gcloud auth application-default login
fi

PROJECT_ID=$(grep project_id terraform.tfvars | cut -d'"' -f2)
gcloud config set project "$PROJECT_ID" 2>/dev/null || true

# 4. Terraform init y apply
echo ""
echo "🚀 Inicializando Terraform..."
terraform init

echo ""
echo "📦 Desplegando recursos Firebase (Firestore, Web App)..."
terraform apply

# 5. Habilitar auth anónima
echo ""
echo "🔑 Habilitando autenticación anónima..."
gcloud alpha firebase auth providers update anonymous --project="$PROJECT_ID" --enable 2>/dev/null || {
  echo "⚠️  No se pudo habilitar auth anónima por CLI."
  echo "   Habilítala en: Firebase Console > Authentication > Sign-in method > Anonymous"
}

# 6. Guardar configuración Firebase
echo ""
echo "📝 Guardando configuración Firebase..."
terraform output -raw firebase_config_json > ../src/firebase-config.json
echo "✅ Config guardada en src/firebase-config.json"

echo ""
echo "=== Despliegue completado ==="
echo "Proyecto: $PROJECT_ID"
echo ""
echo "Para probar en local:"
echo "  cd .. && npm install && npm start"
