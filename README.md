<div align="center">

# ⚡ HackL0g.io

**Bitácora de ciberseguridad: write-ups de máquinas, noticias comentadas y guías de hacking ético.**

[![🌐 Blog](https://img.shields.io/badge/🌐_Blog-1drag0n2.github.io-000000?style=for-the-badge&logo=githubpages&logoColor=white)](https://1drag0n2.github.io)
[![Astro](https://img.shields.io/badge/Astro-5.x-FF5D01?style=for-the-badge&logo=astro&logoColor=white)](https://astro.build)
[![License](https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge)](LICENSE)
[![Status](https://img.shields.io/badge/Status-Online-22c55e?style=for-the-badge)](https://1drag0n2.github.io)

</div>

---

## 🚀 ¿Qué es esto?

**HackL0g.io** es mi blog personal de ciberseguridad. Aquí documento lo que voy aprendiendo mientras resuelvo máquinas, analizo noticias del sector y pruebo herramientas de pentesting.

El sitio es **estático** (Astro + GitHub Pages), sin backend, sin base de datos y sin cookies. Cero coste, cero tracking.

## 📂 Qué vas a encontrar

| Sección | Contenido |
|---|---|
| 🎯 **Write-ups** | Máquinas de HTB, THM y CTFs resueltos paso a paso |
| 📰 **Noticias** | Actualidad de seguridad comentada y sin humo |
| 🛠️ **Tutoriales** | Guías prácticas de herramientas de hacking ético |
| 📝 **Experiencias** | Notas de campo y aprendizajes varios |
| 🖼️ **Galería** | Fotos de eventos, labs y setups |
| 🎓 **Certificados** | Certificaciones obtenidas (con ID tapado, por si acaso) |

## 🌐 Visita el blog

👉 **[https://1drag0n2.github.io](https://1drag0n2.github.io)**

## 🧱 Stack

- **Framework:** [Astro](https://astro.build) 5.x
- **Estilos:** CSS puro, tema oscuro con acento ámbar
- **Contenido:** Markdown con content collections
- **Hosting:** GitHub Pages
- **CI/CD:** GitHub Actions (deploy automático en cada push a `main`)
- **Seguridad:** CSP estricta, sin JavaScript de terceros, sin fuentes externas

## ✍️ Añadir contenido

Crea un `.md` en `src/content/posts/` con este frontmatter:

```markdown
---
title: "Nombre de la entrada"
description: "Resumen breve, sin datos sensibles"
date: 2026-12-22
section: writeups
tags: [htb, linux, redis]
---
```

Valores válidos para `section`: `noticias`, `writeups`, `tutoriales`, `experiencias`.

Con `draft: true` la entrada no se publica pero sí queda en el repo.

## 🛠️ Desarrollo local

```bash
npm install
npm run dev
```

## 📜 Licencia

MIT. Usa lo que quieras, pero no me hagas responsable de nada.

---

<div align="center">

Hecho con ☕ y demasiadas máquinas resueltas de madrugada.

</div>
