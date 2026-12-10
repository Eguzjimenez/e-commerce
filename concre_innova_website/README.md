# Concre Innova — frontend

Requiere Node.js 22. Instalar con `npm ci`.

- `npm start`: servidor local de Vite.
- `npm test -- --watchAll=false --runInBand`: pruebas Jest.
- `npm run build`: version de produccion en `build`.
- `npm run preview`: revisar el build local.

Configurar `REACT_APP_API_URL` con la URL publica del backend. Las variables
`REACT_APP_` se incluyen en el navegador y nunca deben contener secretos.
El deployment continua publicando `build` en Azure Static Web Apps.
Los overrides de glob y minimatch actualizan dependencias de las pruebas a
versiones corregidas; se validan con toda la suite de Jest.
