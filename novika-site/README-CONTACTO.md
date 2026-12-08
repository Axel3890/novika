# Contacto de Novika

El botón Enviar consulta llama a POST /api/contact en el mismo dominio. El servidor manda a hola@novika.com.ar y pone el correo del visitante en Reply-To. No se guardan mensajes ni se registran sus datos en el servidor.

## Configuración

En el proyecto de Vercel que tiene el dominio novika.com.ar, agregar SMTP_HOST, SMTP_PORT (465 TLS directo o 587 STARTTLS), SMTP_USER y SMTP_PASS como variables de servidor. Usar el host SMTP de salida y credenciales que indique el proveedor del buzón: los registros MX no son los datos de envío. SMTP_USER debe ser una dirección válida autorizada por el proveedor como remitente. Nunca compartir contraseñas en chat, commitearlas ni incorporarlas al frontend. Para un preview en otro host, CONTACT_ORIGINS admite orígenes HTTPS exactos, separados por comas. Los dominios canónicos ya están permitidos.

Antes de publicar: configurar el proveedor, probar desde el preview con datos ficticios, verificar recepción en el buzón y que Responder apunte al visitante. El límite local por IP es por instancia; antes de ampliar el tráfico, configurar también un límite persistente en la capa de hosting para POST /api/contact. El enlace de correo sigue como alternativa.

Pruebas locales: npm run check y node --test contact.test.cjs. Sin configuración SMTP, la página conserva la consulta y avisa que no pudo enviarla.
