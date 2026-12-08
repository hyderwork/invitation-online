-- Permit supported source and preview assets for the administrator template importer.
update storage.buckets
set file_size_limit = 52428800,
    allowed_mime_types = array[
      'image/jpeg','image/png','image/webp','image/avif','image/svg+xml',
      'application/zip','application/x-zip-compressed','application/json',
      'application/pdf','image/vnd.adobe.photoshop','application/postscript'
    ]
where id = 'everly-template-assets';
