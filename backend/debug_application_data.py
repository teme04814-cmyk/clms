import os
import django
import sys
import json

sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from applications.models import Application
from licenses.models import License

import base64
from django.core.files.base import ContentFile
from documents.models import Document

try:
    app = Application.objects.last()
    print(f"Latest Application ID: {app.id}")
    
    lic = License.objects.filter(owner=app.applicant).last()
    print(f"Latest License ID: {lic.id}")
    
    if lic.license_photo:
        print(f"License already has a photo: {lic.license_photo.url}")
    else:
        print("License has no photo. Attempting to fix...")
        base_data = app.data or {}
        
        # Base64 handling removed — photos must be uploaded as files
        print("\n--- Skipping Base64 photo handling ---")
        
        # 1. Try to get from Documents
        if not lic.license_photo and isinstance(base_data.get('documents'), dict):
            print("\n--- Trying Step 2 (Documents) ---")
            photo_id = base_data['documents'].get('companyPhoto') or base_data['documents'].get('professionalPhoto')
            print(f"Photo ID: {photo_id}")
            
            if photo_id:
                try:
                    doc = Document.objects.get(id=int(photo_id))
                    print(f"Document found: {doc.file.name}")
                    if doc.file:
                        file_name = doc.file.name.split('/')[-1]
                        print(f"Saving {file_name} from Document...")
                        lic.license_photo.save(file_name, doc.file.open(), save=True)
                        print("Successfully saved photo from Document.")
                except Exception as e:
                    print(f"Error in Step 2: {e}")

except Exception as e:
    print(f"Error: {e}")
