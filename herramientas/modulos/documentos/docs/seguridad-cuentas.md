# Seguridad de tus cuentas (lista de comprobación para Carlos)

Las webs casi no tienen por dónde ser atacadas. Lo que sí importa son tus cuentas: si alguien entra a GitHub, Cloudflare o al registro de dominios, puede cambiar o tumbar las webs de todos tus clientes. Esta lista la haces tú, con calma, en una tarde. Nadie debe entrar por ti ni pedirte tus claves.

Los nombres de los menús cambian de vez en cuando; si algo no está exacto, busca la palabra clave (por ejemplo "Security" o "Two-factor").

## Antes de empezar (10 minutos)

1. **Un gestor de contraseñas.** Usa el de Google o el de Apple que ya tienes, o Bitwarden (gratis). Cada cuenta lleva una contraseña distinta, larga y generada por el gestor. Si hoy repites contraseñas, cámbialas mientras haces esta lista.
2. **Una app de códigos (autenticador).** Instala Google Authenticator, Microsoft Authenticator o Aegis (el último es solo Android). Es la app que muestra un número de 6 cifras que cambia cada 30 segundos. Es mejor que recibir el código por SMS, porque el SMS se puede robar.
3. **Un lugar seguro para los códigos de recuperación.** Son una lista de códigos que sirven una sola vez si pierdes el teléfono. Guárdalos en tu gestor de contraseñas y también impresos o en una nota en papel en tu casa. **No** los guardes solo en el mismo teléfono ni en una carpeta de OneDrive sin protección.

## Orden recomendado

Empieza por la que más daño puede hacer: primero el correo (con él se recuperan todas las demás cuentas), luego GitHub, Cloudflare, Porkbun, Netlify y Firebase.

### 1. Tu correo (el principal con el que abriste las demás cuentas)

1. Gmail: entra a `myaccount.google.com`, ve a **Seguridad**.
2. **Verificación en dos pasos**: actívala. Pon primero la app autenticadora y deja el teléfono como respaldo.
3. En la misma pantalla crea **Claves de acceso (passkeys)**: sigue el asistente; usa el desbloqueo de tu teléfono (huella o cara). Esto te deja entrar sin contraseña y no se puede robar con una página falsa.
4. Descarga los **Códigos de respaldo** (están dentro de la verificación en dos pasos) y guárdalos como se dijo arriba.
5. Revisa **Tus dispositivos**: cierra la sesión de cualquier aparato que no reconozcas.
6. Revisa **Conexiones con terceros / Aplicaciones con acceso a tu cuenta**: quita las que ya no uses.
7. Revisa **Información de recuperación**: que el teléfono y el correo de recuperación sean tuyos y estén al día.

Si tu correo no es de Google, busca en su configuración las mismas cuatro cosas: verificación en dos pasos, claves de acceso, dispositivos conectados y datos de recuperación.

### 2. GitHub (`github.com`, cuenta Thecarlos583)

1. Foto de perfil, arriba a la derecha, luego **Settings**, luego **Password and authentication**.
2. **Two-factor authentication**: pulsa **Enable** y elige **Authenticator app**. Escanea el código QR con tu app de códigos y escribe el número que te muestra.
3. GitHub te muestra los **códigos de recuperación** (recovery codes): descárgalos y guárdalos ya mismo. Sin ellos, si pierdes el teléfono, pierdes la cuenta.
4. En esa misma página, en **Passkeys**, pulsa **Add a passkey** y sigue el asistente con la huella del teléfono o la computadora.
5. **Sesiones y dispositivos:** en Settings, **Sessions**: cierra las que no reconozcas.
6. **Aplicaciones conectadas:** en Settings, **Applications**: revisa **Authorized OAuth Apps**, **Authorized GitHub Apps** y **Installed GitHub Apps**; con **Revoke** quitas las que no uses o no reconozcas.
7. **Llaves y tokens:** en Settings, **SSH and GPG keys** (borra las de equipos que ya no tienes) y **Developer settings**, luego **Personal access tokens** (borra los viejos o sin uso y deja los que tengan fecha de vencimiento).
8. Confirma que tus repositorios con datos de clientes sigan **privados**.

### 3. Cloudflare (`dash.cloudflare.com`)

Esta es la cuenta más delicada: ahí viven los Workers, las bases D1 y el DNS de los dominios.

1. Arriba a la derecha, el icono de perfil, luego **My Profile**, luego **Authentication**.
2. **Two-Factor Authentication**: actívala con la app autenticadora. Guarda los **códigos de respaldo** que te da.
3. En la misma pantalla, **Security keys / Passkeys**: agrega una passkey con tu teléfono o computadora si te lo ofrece.
4. **API Tokens** (en My Profile): borra los tokens que no uses. No uses la "Global API Key"; si existe una activa y no la necesitas, cámbiala (**Change**) para que la vieja deje de servir.
5. **Active sessions**: cierra las que no reconozcas.
6. Si hay otras personas en la cuenta (**Manage Account**, luego **Members**), deja solo a quien deba estar y con el rol más bajo que le sirva.

### 4. Porkbun (dominios)

1. Entra a `porkbun.com`, **Account**, luego **Settings / Security**.
2. Activa la **verificación en dos pasos** con la app autenticadora y guarda los códigos de respaldo.
3. Revisa que el **correo de la cuenta** sea el correo seguro del paso 1.
4. En cada dominio importante, activa el **bloqueo de transferencia** (Domain lock / Transfer lock; suele venir activo: compruébalo).
5. Si tienes **Auto-renew** apagado en algún dominio de un cliente que ya pagó, enciéndelo: un dominio vencido lo puede registrar otra persona.
6. Revisa los **dispositivos / sesiones activas** y cierra los desconocidos.

### 5. Netlify

1. Foto de perfil, luego **User settings**, luego **Security**.
2. Activa **Two-factor authentication** con la app autenticadora y guarda los **códigos de recuperación**.
3. Si entras con "Sign in with GitHub", la seguridad real es la de GitHub (paso 2): comprueba que esté hecha. Si entras con correo y contraseña, usa una contraseña única del gestor.
4. **Applications**: revisa los **Personal access tokens** y las apps autorizadas; borra las que no uses.
5. Revisa que la lista de personas del equipo (**Team settings**, luego **Members**) sea la correcta.

### 6. Firebase (cuenta de Google)

Firebase usa tu cuenta de Google, así que se protege con el paso 1 (verificación en dos pasos y passkeys en esa cuenta). Además:

1. En `console.firebase.google.com`, **Configuración del proyecto**, luego **Usuarios y permisos**: deja solo las personas necesarias.
2. En cada proyecto, revisa que las **reglas de Firestore y Storage** no estén en modo abierto ("allow read, write: if true"). Si ves eso, avísame y lo corregimos en otra sesión.
3. Las claves de API del navegador de Firebase no son secretas, pero sí conviene **restringirlas por dominio** en Google Cloud (**APIs y servicios**, luego **Credenciales**).

## Revisión cada 3 meses (5 minutos)

- Abre en cada cuenta la lista de sesiones y de aplicaciones conectadas y borra lo que no conozcas.
- Prueba que todavía tienes a mano los códigos de recuperación.
- Cambia de contraseña solo si hubo un aviso de filtración o si compartiste una.

## Si algún día sospechas que entraron a una cuenta

1. Cambia la contraseña de esa cuenta **desde otro aparato**.
2. Cierra todas las sesiones y revoca todos los tokens.
3. Revisa el correo: busca avisos de "nuevo inicio de sesión" o "cambio de correo".
4. Avísame con lo que viste (sin pegar contraseñas ni códigos) y lo revisamos juntos.

## Qué no hacer

- No compartas códigos de verificación ni de recuperación con nadie, aunque diga ser de soporte de GitHub, Cloudflare o Meta.
- No guardes contraseñas, tokens ni llaves en carpetas de OneDrive ni dentro de los repos: van en `%USERPROFILE%\secretos\` o en los secretos del Worker.
- No uses la misma contraseña en dos servicios.
