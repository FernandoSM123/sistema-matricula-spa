// El modo oscuro antes del primer pintado, para que no se vea un destello del claro (SPEC-14-apariencia,
// decisión 15). Las mismas reglas que ThemeService: el modo guardado o, si no hay, el del sistema.
// Solo lee localStorage; ThemeService es el único que escribe.
// Va en un archivo y no en línea en index.html, para que la Content Security Policy no tenga que
// permitir scripts en línea (SPEC-21-despliegue, T4). Se carga sin defer ni async: corre igual antes
// del primer pintado.
try {
  const mode = localStorage.getItem('matricula.theme');
  const dark = mode === 'dark' || (mode !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  if (dark) document.documentElement.classList.add('sm-dark');
} catch {}
