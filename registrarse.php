<?php
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }

    include("conexion.php");

    $mensajeError = ""; 
    $scriptConsola = "";

    function consoleError($mensaje) {
        $jsMensaje = json_encode("Error de la API: " . $mensaje);
        return "<script>console.error($jsMensaje);</script>";
    }

    if ($_SERVER["REQUEST_METHOD"] === "POST") {
        // Validar y asignar valores por defecto en caso de venir vacíos
        $dni = trim($_POST["dni"] ?? '');
        $nombreCompleto = trim($_POST["nombre_completo"] ?? '');
        $mail = trim($_POST["email"] ?? '');
        $socio = !empty($_POST["socio"]) ? $_POST["socio"] : null; 
        $carrera = !empty($_POST["carrera"]) ? $_POST["carrera"] : null;
        $contrasena = $_POST["contrasena"] ?? '';
        $telefono = trim($_POST["telefono"] ?? '');
        $recurso = $_POST["recurso"] ?? 'usuarios';
        $consulta = $_POST["consulta"] ?? 'Create';

        $datos = [  //declarar los datos a enviar a la API
            "mensaje" => "Usuario recibido correctamente",
            "dni" => $dni,
            "nombre_completo" => $nombreCompleto,
            "email" => $mail,
            "socio" => $socio,
            "carrera" => $carrera,
            "contrasena" => $contrasena,
            "telefono" => $telefono,
            "recurso" => $recurso,
            "consulta" => $consulta
        ];

        // Convertir a JSON
        $payload = json_encode($datos);

        // Construir la URL hacia API.php
        $protocolo = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? "https://" : "http://";
        $host = $_SERVER['HTTP_HOST'];
        $dir = str_replace('\\', '/', dirname($_SERVER['PHP_SELF']));
        $dir = ($dir === '/') ? '' : rtrim($dir, '/');
        $urlApi = $protocolo . $host . $dir . "/API.php";

        // Configurar la petición HTTP hacia la API
        $opciones = [
            "http" => [
                "header" => "Content-Type: application/json\r\n",
                "method" => "POST",
                "content" => $payload,
                "ignore_errors" => true
            ]
        ];

        $contexto = stream_context_create($opciones);
        $resultado = @file_get_contents($urlApi, false, $contexto);

        if ($resultado !== false) {
            $respuesta = json_decode($resultado, true);

            if (isset($respuesta['mensaje'])) {
                $_SESSION['id'] = $respuesta['idUsuario'];
                $_SESSION['usuario'] = $respuesta['usuario'];
                $_SESSION['admin'] = $respuesta['admin'] ?? 0;
                header("Location: inicio.php");
                exit;
            } else {
                $mensajeError = $respuesta['error'] ?? "Error al registrar usuario.";
                
                $errorDetalle = $respuesta['error'] ?? "Respuesta de la API: " . htmlspecialchars($resultado);
                $scriptConsola = consoleError($errorDetalle);
            }
        } else {
            $mensajeError = "No se pudo realizar la llamada HTTP a la API.";

            $errorDetalle = "Error de red o file_get_contents falló al conectar a: " . $urlApi;
            $scriptConsola = consoleError($errorDetalle); 
        }
    }
?>
<!DOCTYPE html> 
<html lang="es"> 
<head> 
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0"> 
    <title>Registrarse</title>
    <link rel="stylesheet" href="registrarse.css"> 
    <script src="https://code.iconify.design/iconify-icon/1.0.7/iconify-icon.min.js"></script>
    <link rel="icon" type="image/x-icon" href="iconos/logo.ico">
</head> 
<body> 
    <div class="EsquinaCirculo"></div>
    <img src="curvas/curva.png" alt="" class="EsquinaCurva">
    
    <div class="fondoAzul-Celular"><img src="curvas/curva2 - celular.png" alt="fondoCelular"></div>
    <div class="FondoVerde">
        <img src="curvas/curva2.png" alt="" class="fondoAzul">
        
        <div class="ContenedorLogo">
            <img src="iconos/logo.jpg" alt="" class="Logo">
        
            <div class="TextosLogo">
                <h1 class="Cooperadora"><span class="Verde">A</span>SOCIACIÓN <span class="Verde">C</span>OOPERADORA</h1>
                <h2 class="Instituto">Instituto Superior de Formación Docente y Técnica N°31</h2>
            </div>
        </div>

        <div class="ContenedorLogoNegro">
            <img src="iconos/logoNegro.png" alt="" class="LogoNegro">

            <div class="ISFDYT"><span class="Verde">ISFDyT N°31</span></div>
            <div class="Necochea">Necochea</div>
        </div>

        <div class="Contenedor"> 
            <form method="POST" action="" class="form">
                <h2>REGISTRARSE</h2> 

                <div class="campo"> 
                    <label>DNI</label>
                    <input type="text" name="dni" maxlength="8" minlength="7" pattern="[0-9]{7,8}" inputmode="numeric" title="Ingrese entre 7 y 8 números sin puntos" placeholder="Ingrese su DNI" required> 
                </div> 

                <div class="campo">
                    <label>NOMBRE COMPLETO</label> 
                    <input type="text" name="nombre_completo" minlength="3" placeholder="Ingrese su nombre completo" required> 
                </div> 

                <div class="campo email"> 
                    <label>E-MAIL</label> 
                    <input type="email" name="email" placeholder="Ingrese su e-mail" required>
                </div>

                <div class="campo"> 
                    <label>TIPO DE SOCIO</label>
                    <select id="socio" name="socio" onchange="mostrarCarrera()" required>
                        <option value="" disabled selected hidden>¿Qué tipo de voluntario sos?</option>
                        <?php 
                            $sql_socio = "SELECT * FROM socio";
                            $resultadosocio = mysqli_query($conexion, $sql_socio);
                            while ($row = $resultadosocio->fetch_assoc()): ?>
                            <option value="<?= $row['id'] ?>"><?= htmlspecialchars($row['nombre']) ?></option>
                        <?php endwhile; ?>
                    </select> 
                </div> 

                <div class="campo"> 
                    <label>CARRERA</label>
                    <select id="carrera" name="carrera" disabled> 
                        <option value="" disabled selected hidden>Seleccione su carrera</option>
                        <?php 
                            $sql_carrera = "SELECT * FROM carrera";
                            $resultadoCarrera = mysqli_query($conexion, $sql_carrera);
                            while ($row = $resultadoCarrera->fetch_assoc()): ?>
                            <option value="<?= $row['id'] ?>"><?= htmlspecialchars($row['nombre']) ?></option>
                        <?php endwhile; ?>
                    </select> 
                </div> 

                <div class="campo"> 
                    <label>CONTRASEÑA</label> 
                    <input type="password" name="contrasena" minlength="6" maxlength="8" placeholder="Ingrese su contraseña (6 a 8 caracteres)" required>
                </div> 

                <div class="campo"> 
                    <label>TELÉFONO</label> 
                    <input type="tel" name="telefono" minlength="6" maxlength="20" pattern="[0-9+\-\s()]{6,20}" oninput="this.value = this.value.replace(/[^0-9+\-\s()]/g, '')" title="Ingrese solo números, espacios o guiones (sin letras)" placeholder="Ingrese su teléfono" required> 
                </div>

                <?php if (!empty($mensajeError)): ?>
                    <div class="error" style="color: red; margin-bottom: 10px;"><?= htmlspecialchars($mensajeError) ?></div>
                <?php endif; ?>

                <input type="hidden" name="recurso" value="usuarios">
                <input type="hidden" name="consulta" value="Create">
                
                <button type="submit">CREAR CUENTA</button> 

                <p class="login"> ¿Ya tienes una cuenta? <a href="iniciarSesion.php">¡Inicia sesión!</a> </p>
            </form> 
        </div>
    </div> 

    <script src="registrarse.js"></script>
    <?php echo $scriptConsola; ?>
</body> 
</html> 
<?php
$conexion->close();
?>