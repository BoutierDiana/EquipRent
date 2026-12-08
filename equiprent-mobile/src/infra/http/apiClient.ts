import { tokenStorage } from '../../security/tokenStorage';
import { MODO_DISPOSITIVO, tokenDispositivo, type RespuestaDispositivo } from '../../security/sesionDispositivo';

// INFRAESTRUCTURA HTTP (Guía 08): cliente HTTP único de EquipRent Mobile.
// Las pantallas NO llaman a fetch directamente: pasan por los servicios
// (unidadesApi, mantenimientosApi, healthApi) y los servicios pasan por aquí.
// Cambiar la URL o agregar cabeceras (por ejemplo, el token JWT de la Guía 11)
// se hace en un solo lugar.

/**
 * URL base del backend Spring Boot.
 * Se configura en equiprent-mobile/.env.local (ver .env.example):
 *   EXPO_PUBLIC_API_URL=http://10.0.2.2:8080/api
 * - Android Emulator: 10.0.2.2 es el alias del localhost de la PC anfitriona.
 *   Dentro del emulador, "localhost" apunta al propio teléfono virtual.
 * - Teléfono físico con Expo Go: usar la IP de la PC en la red Wi-Fi
 *   (por ejemplo http://192.168.0.15:8080/api).
 * Tras cambiar el .env hay que reiniciar Metro (npx expo start -c).
 */
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8080/api';

/** Render Free puede tardar más de un minuto en reactivar Spring Boot tras un periodo inactivo. */
export const TIEMPO_LIMITE_MS = /^https:\/\/[^/]+\.onrender\.com(?:\/|$)/i.test(API_BASE_URL)
    ? 180_000
    : 10_000;

/** Error HTTP con el código de estado devuelto por el backend (400, 404, 409, 500...). */
export class HttpError extends Error {
    readonly status: number;
    /** Errores por campo que devuelve @Valid en Spring Boot (si existen). */
    readonly fieldErrors: Record<string, string>;

    constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
        super(message);
        this.status = status;
        this.fieldErrors = fieldErrors;
        this.name = 'HttpError';
    }
}

/**
 * Guía 11: función que se ejecuta cuando el backend responde 401 a una ruta protegida
 * (token vencido o inválido). AuthContext la registra para cerrar la sesión.
 */
let alNoAutorizado: (() => void) | null = null;
export function registrarAlNoAutorizado(funcion: (() => void) | null): void {
    alNoAutorizado = funcion;
}

/** Forma del cuerpo de error que devuelve el backend (record ApiError). */
type CuerpoError = { message?: unknown; fieldErrors?: Record<string, string> };

/**
 * Ejecuta una petición HTTP y devuelve el JSON ya tipado.
 *
 * IMPORTANTE: fetch solo rechaza la promesa cuando falla la RED.
 * Un 404 o un 500 llegan como respuesta "exitosa" de fetch; por eso se revisa
 * respuesta.ok y se lanza el error a mano.
 *
 * Tipos de fallo que distingue:
 *  - Tiempo agotado             -> Error 'El servidor no respondió...'
 *  - Sin conexión / URL errónea -> Error 'Fallo de conexión...'
 *  - Respuesta no JSON          -> HttpError 502
 *  - 4xx / 5xx                  -> HttpError con el mensaje del backend
 */
export async function requestHttp<T>(
    ruta: string,
    opciones: RequestInit = {},
    tiempoLimiteMs: number = TIEMPO_LIMITE_MS
): Promise<T> {
    if (!ruta.startsWith('/')) {
        throw new Error('La ruta debe comenzar con "/": el token solo viaja a API_BASE_URL.');
    }
    if (MODO_DISPOSITIVO) {
        if (ruta === '/health' || ruta.startsWith('/auth/')) {
            return enviarHttp<T>(ruta, opciones, tiempoLimiteMs, null);
        }
        const abrir = (claveInstalacion: string | null) => enviarHttp<RespuestaDispositivo>(
            '/auth/dispositivo', { method: 'POST', body: JSON.stringify({ claveInstalacion }) }, tiempoLimiteMs, null
        );
        const token = await tokenDispositivo(abrir);
        try {
            return await enviarHttp<T>(ruta, opciones, tiempoLimiteMs, token);
        } catch (error) {
            if (!(error instanceof HttpError) || error.status !== 401) throw error;
            return enviarHttp<T>(ruta, opciones, tiempoLimiteMs, await tokenDispositivo(abrir, token));
        }
    }
    const token = await tokenStorage.leer().catch(() => null);
    return enviarHttp<T>(ruta, opciones, tiempoLimiteMs, token);
}

async function enviarHttp<T>(ruta: string, opciones: RequestInit, tiempoLimiteMs: number, token: string | null): Promise<T> {
    const url = `${API_BASE_URL}${ruta}`;
    const controlador = new AbortController();
    const temporizador = setTimeout(() => controlador.abort(), tiempoLimiteMs);
    // Guía 13: con FormData NO se fija Content-Type; fetch agrega 'multipart/form-data; boundary=...'.
    const esMultipart = typeof FormData !== 'undefined' && opciones.body instanceof FormData;

    let respuesta: Response;
    try {
        respuesta = await fetch(url, {
            ...opciones,
            signal: controlador.signal,
            headers: {
                Accept: 'application/json',
                ...(esMultipart ? {} : { 'Content-Type': 'application/json' }),
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                ...opciones.headers,
            },
        });
    } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
            throw new Error(`El servidor no respondió en ${tiempoLimiteMs / 1000} segundos: ${url}`);
        }
        // Servidor apagado, IP incorrecta o sin Wi-Fi.
        throw new Error(`Fallo de conexión con el backend: No se pudo recuperar ${url}`);
    } finally {
        clearTimeout(temporizador);
    }

    // Se lee como texto primero: así un cuerpo vacío (204) o un HTML de error no rompen JSON.parse.
    const texto = await respuesta.text();
    let datos: unknown = null;
    if (texto) {
        try {
            datos = JSON.parse(texto);
        } catch {
            if (respuesta.ok) {
                throw new HttpError(502, `El servidor no envió JSON válido en ${url}`);
            }
        }
    }

    if (!respuesta.ok) {
        // 401 en una ruta protegida = la sesión ya no sirve (el 401 del login es "clave mala").
        if (!MODO_DISPOSITIVO && respuesta.status === 401 && token && ruta !== '/auth/login') {
            alNoAutorizado?.();
        }
        const cuerpo = (datos ?? {}) as CuerpoError;
        const mensaje =
            typeof cuerpo.message === 'string' && cuerpo.message
                ? cuerpo.message
                : `El servidor respondió ${respuesta.status} en ${url}`;
        throw new HttpError(respuesta.status, mensaje, cuerpo.fieldErrors ?? {});
    }

    // 204 No Content (por ejemplo, un DELETE): datos queda en null.
    return datos as T;
}

/**
 * Texto legible para mostrar un error en pantalla (Alert o mensaje rojo).
 * 409 = conflicto de negocio (duplicado, tiene dependencias), 400 = validación,
 * 404 = no existe; cualquier otro caso usa el mensaje original.
 */
export function mensajeDeError(error: unknown): string {
    if (error instanceof HttpError) {
        const prefijo =
            error.status === 409
                ? 'Conflicto'
                : error.status === 400
                  ? 'Datos rechazados'
                  : error.status === 401
                  ? 'Sesión requerida'
                  : error.status === 413
                  ? 'Archivo demasiado grande'
                  : error.status === 404
                    ? 'No encontrado'
                    : `Error ${error.status}`;
        return `${prefijo} (HTTP ${error.status}): ${error.message}`;
    }
    return error instanceof Error ? error.message : 'Error inesperado.';
}
