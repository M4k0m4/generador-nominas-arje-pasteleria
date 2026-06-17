# Requirements Document

## Introduction

Esta especificación define los requisitos para migrar la aplicación ARJÉ-PASTELERÍA de una arquitectura basada en Firebase (autenticación y Firestore) a una arquitectura 100% local que funcione sin servicios externos. La aplicación resultante debe ejecutarse completamente en el navegador del cliente, persistiendo datos en localStorage y eliminando todas las dependencias de Firebase.

## Glossary

- **Application**: La aplicación web ARJÉ-PASTELERÍA construida con React + TypeScript + Vite
- **Firebase_Module**: El módulo src/lib/firebase.ts y archivos de configuración relacionados (firebase-applet-config.json, firebase-blueprint.json, firestore.rules)
- **Auth_Store**: El store Zustand ubicado en src/store/useAuthStore.ts responsable de la autenticación
- **App_Store**: El store Zustand ubicado en src/store/useAppStore.ts responsable del estado de la aplicación
- **Local_Storage**: API del navegador para persistencia de datos en el cliente (window.localStorage)
- **Hardcoded_Users**: Dos usuarios predefinidos como constantes en el código fuente para autenticación local
- **Component**: Cualquier componente React en src/components/ que interactúa con Firebase
- **Build_Output**: La carpeta /dist generada por el comando npm run build
- **Static_Mode**: Modo de ejecución donde la aplicación funciona abriendo index.html directamente sin servidor web

## Requirements

### Requirement 1: Eliminación Completa de Firebase

**User Story:** Como desarrollador, quiero eliminar todas las dependencias y archivos de Firebase, para que la aplicación no tenga ninguna conexión externa.

#### Acceptance Criteria

1. THE Application SHALL eliminar el archivo src/lib/firebase.ts
2. THE Application SHALL eliminar el archivo firebase-applet-config.json
3. THE Application SHALL eliminar el archivo firebase-blueprint.json
4. THE Application SHALL eliminar el archivo firestore.rules
5. THE Application SHALL eliminar la dependencia "firebase" del package.json
6. WHEN se ejecuta npm run build, THE Application SHALL completar sin errores relacionados con Firebase
7. THE Build_Output SHALL no contener ningún import o referencia a módulos de Firebase

### Requirement 2: Autenticación Local con Usuarios Hardcodeados

**User Story:** Como usuario del sistema, quiero iniciar sesión con credenciales locales predefinidas, para que pueda acceder a la aplicación sin servicios externos.

#### Acceptance Criteria

1. THE Auth_Store SHALL definir exactamente dos Hardcoded_Users como constantes en el código
2. THE Auth_Store SHALL implementar una función de login que valide email y contraseña contra los Hardcoded_Users
3. WHEN un usuario ingresa credenciales válidas, THE Auth_Store SHALL establecer el estado de usuario autenticado
4. WHEN un usuario ingresa credenciales inválidas, THE Auth_Store SHALL retornar un mensaje de error
5. THE Auth_Store SHALL eliminar todos los imports de firebase/auth
6. THE Auth_Store SHALL persistir el estado de sesión en Local_Storage
7. WHEN la aplicación se recarga, THE Auth_Store SHALL restaurar la sesión desde Local_Storage si existe

### Requirement 3: Modificación del Componente Login

**User Story:** Como usuario, quiero un formulario de login simplificado que funcione con autenticación local, para que pueda acceder sin opciones de Google o registro.

#### Acceptance Criteria

1. THE Component Login.tsx SHALL eliminar todos los imports de Firebase
2. THE Component Login.tsx SHALL eliminar el botón de autenticación con Google
3. THE Component Login.tsx SHALL eliminar la funcionalidad de registro (createUserWithEmailAndPassword)
4. THE Component Login.tsx SHALL conectarse al Auth_Store local para validación de credenciales
5. WHEN un usuario envía el formulario, THE Component Login.tsx SHALL llamar a la función de login del Auth_Store
6. THE Component Login.tsx SHALL mostrar mensajes de error apropiados para credenciales inválidas

### Requirement 4: Persistencia de Datos en Local Storage

**User Story:** Como usuario, quiero que todos mis datos se guarden localmente en el navegador, para que pueda trabajar sin conexión a internet.

#### Acceptance Criteria

1. THE App_Store SHALL implementar funciones para guardar datos en Local_Storage
2. THE App_Store SHALL implementar funciones para leer datos desde Local_Storage
3. THE App_Store SHALL eliminar todos los imports de firebase/firestore
4. WHEN se crea un nuevo registro (empleado, pedido, cotización, etc.), THE App_Store SHALL guardarlo en Local_Storage
5. WHEN se actualiza un registro existente, THE App_Store SHALL actualizar el valor en Local_Storage
6. WHEN se elimina un registro, THE App_Store SHALL removerlo de Local_Storage
7. WHEN la aplicación se carga, THE App_Store SHALL restaurar todos los datos desde Local_Storage
8. THE App_Store SHALL serializar datos complejos a JSON antes de guardar en Local_Storage
9. THE App_Store SHALL deserializar datos JSON al leer desde Local_Storage

### Requirement 5: Modificación de Componentes de Datos

**User Story:** Como desarrollador, quiero actualizar todos los componentes que usan Firestore, para que utilicen Local_Storage en su lugar.

#### Acceptance Criteria

1. THE Component Employees.tsx SHALL eliminar imports de firebase/firestore
2. THE Component Attendance.tsx SHALL eliminar imports de firebase/firestore
3. THE Component Orders.tsx SHALL eliminar imports de firebase/firestore
4. THE Component Quotations.tsx SHALL eliminar imports de firebase/firestore
5. THE Component Payroll.tsx SHALL eliminar imports de firebase/firestore
6. THE Component Reports.tsx SHALL eliminar imports de firebase/firestore
7. THE Component Dashboard.tsx SHALL eliminar imports de firebase/firestore
8. WHEN un Component necesita leer datos, THE Component SHALL obtenerlos del App_Store que usa Local_Storage
9. WHEN un Component necesita escribir datos, THE Component SHALL usar funciones del App_Store que persisten en Local_Storage

### Requirement 6: Generación de PDFs sin Servicios Externos

**User Story:** Como usuario, quiero generar PDFs de cotizaciones y nóminas localmente, para que no dependa de servicios externos.

#### Acceptance Criteria

1. WHERE el Component Quotations.tsx genera PDFs, THE Component SHALL usar la librería jsPDF
2. WHERE el Component Payroll.tsx genera PDFs, THE Component SHALL usar la librería jsPDF
3. THE Application SHALL eliminar cualquier llamada fetch o axios a APIs externas para generación de PDFs
4. WHEN un usuario solicita generar un PDF, THE Component SHALL crear el PDF completamente en el navegador
5. THE Component SHALL usar html2canvas si necesita capturar contenido HTML para el PDF

### Requirement 7: Eliminación de Utilidades Firebase

**User Story:** Como desarrollador, quiero limpiar el archivo de utilidades, para que no contenga referencias a Firebase.

#### Acceptance Criteria

1. THE Application SHALL revisar src/lib/utils.ts en busca de imports de Firebase
2. IF src/lib/utils.ts contiene imports de Firebase, THEN THE Application SHALL eliminarlos
3. THE Application SHALL mantener todas las funciones de utilidad que no dependen de Firebase

### Requirement 8: Build Exitoso y Modo Estático

**User Story:** Como usuario final, quiero poder abrir la aplicación directamente desde el sistema de archivos, para que funcione sin necesidad de un servidor web.

#### Acceptance Criteria

1. WHEN se ejecuta npm run build, THE Application SHALL completar sin errores
2. WHEN se ejecuta npm run build, THE Application SHALL generar la carpeta Build_Output
3. THE Build_Output SHALL contener un archivo index.html funcional
4. WHEN se abre Build_Output/index.html en un navegador, THE Application SHALL cargar correctamente
5. WHEN se ejecuta en Static_Mode, THE Application SHALL permitir login con Hardcoded_Users
6. WHEN se ejecuta en Static_Mode, THE Application SHALL leer y escribir datos en Local_Storage
7. THE Application SHALL configurar Vite para generar rutas relativas en el build (base: './')

### Requirement 9: Verificación de Cero Dependencias Externas

**User Story:** Como desarrollador, quiero verificar que no existan llamadas a servicios externos, para garantizar funcionamiento 100% local.

#### Acceptance Criteria

1. THE Application SHALL no contener imports de paquetes firebase/*
2. THE Application SHALL no contener imports de @google/genai
3. THE Application SHALL no contener llamadas fetch() a URLs externas
4. THE Application SHALL no contener llamadas axios() a URLs externas
5. THE Application SHALL no cargar recursos externos (CDN, Google Fonts) excepto los ya incluidos en el bundle
6. WHEN se inspecciona el tráfico de red en DevTools, THE Application SHALL mostrar cero peticiones HTTP externas después de la carga inicial

### Requirement 10: Preservación de Funcionalidad Existente

**User Story:** Como usuario, quiero que todas las funcionalidades actuales sigan funcionando después de la migración, para mantener la misma experiencia de usuario.

#### Acceptance Criteria

1. THE Application SHALL mantener todos los módulos existentes (Dashboard, Empleados, Asistencia, Pedidos, Cotizaciones, Nómina, Reportes)
2. THE Application SHALL mantener la navegación entre módulos mediante el Sidebar
3. THE Application SHALL mantener la interfaz de usuario existente (componentes UI de shadcn)
4. THE Application SHALL mantener la funcionalidad de creación, lectura, actualización y eliminación de registros
5. THE Application SHALL mantener la generación de reportes y visualizaciones
6. THE Application SHALL mantener el sistema de roles (admin/usuario) basado en los Hardcoded_Users

