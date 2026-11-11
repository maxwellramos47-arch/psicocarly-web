# PsicoCarly - Sistema de Gestión Clínica y Reservas

Plataforma web para agendamiento, gestión de fichas clínicas y firma de consentimientos informados bajo la normativa de salud chilena (Ley N° 20.584 y Ley N° 19.799).

## Características
- Autenticación segura mediante JWT y cookies HttpOnly.
- Validación estricta de esquemas de datos con Zod.
- Cabeceras de seguridad HTTP configuradas con Helmet.
- Consentimiento Informado con Firma Electrónica Simple (FES).
- Gestión de citas, verificación de cupos y control de pagos.
- ORM Prisma con base de datos relacional PostgreSQL (Supabase).
- Pipeline CI/CD con GitHub Actions y suite de pruebas con Jest y Supertest.

## Configuración Local
1. Instalar dependencias: `npm install`
2. Configurar variables de entorno en `.env` (guiarse por `.env.example`).
3. Sincronizar el esquema de base de datos: `npx prisma db push`
4. Ejecutar pruebas unitarias y de integración: `npm test`
5. Iniciar en modo desarrollo: `npm run dev`