# Blog de ciberseguridad (Astro + GitHub Pages)

Sitio estático: sin backend, sin base de datos, sin login. Coste: 0 €.

## Publicar por primera vez
1. Crea un repo **público** en GitHub llamado `TUUSUARIO.github.io`.
2. En `astro.config.mjs` cambia `TUUSUARIO` por tu usuario. Si el repo tiene otro nombre, añade `base: '/nombre-repo'`.
3. Edita nombre y lema en `src/lib/site.ts`.
4. Sube el proyecto a la rama `main`.
5. En GitHub: Settings > Pages > Source: **GitHub Actions**. Cada push a `main` despliega solo.

## Añadir contenido
- **Entradas** (noticias, write-ups, tutoriales, experiencias): un `.md` en `src/content/posts/` con `section:` = `noticias`, `writeups`, `tutoriales` o `experiencias`. Con `draft: true` no se publica.
- **Fotos**: `src/assets/galeria/`. **Certificados**: `src/assets/certificados/`. El pie de foto sale del nombre del archivo (`oscp-offsec.png` → "oscp offsec").
- Borra las 4 entradas de ejemplo.

## Probar en local
```bash
npm install
npm run dev
```

## Seguridad antes de publicar
- Activa 2FA en GitHub y usa llaves SSH o passkeys.
- Write-ups de clientes: nunca sin permiso escrito. Anonimiza dominios, IPs, tokens y capturas.
- Bug bounty: solo reportes que el programa permita divulgar.
- Certificados: tapa credencial ID, QR y enlace de verificación.
- Fotos: revisa que no salgan pantallas con datos, ubicación o redes Wi-Fi.
