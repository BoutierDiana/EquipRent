import React from 'react';
import { Link, Redirect } from 'expo-router';
import { MODO_DISPOSITIVO } from '../security/sesionDispositivo';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MetricCard } from '../components/MetricCard';
import { useEquipRentStats } from '../hooks/useEquipRentStats';
import { PALETTE } from '../theme/palette';

/** Ruta / : menú principal de EquipRent Mobile. */
export default function InicioScreen() {
    if (MODO_DISPOSITIVO) return <Redirect href="/remoto/unidades" />;
    return <InicioLaboratorio />;
}

function InicioLaboratorio() {
    // Guía 07: la pantalla no calcula nada; el hook entrega el resumen ya listo.
    const resumen = useEquipRentStats();
    return (
        <ScrollView contentContainerStyle={styles.contenido}>
            <View style={styles.nodo}>
                <View style={styles.nodoPunto} />
                <Text style={styles.nodoTexto}>ONLINE NODE · EQUIPRENT</Text>
            </View>
            <Text style={styles.etiqueta}>PROGRAMACIÓN APLICADA · 2026-II</Text>
            <Text style={styles.titulo}>Alquiler de Equipamiento Móvil</Text>
            <Text style={styles.descripcion}>
                Gestión técnica y trazabilidad de maquinaria con Expo Router y TypeScript.
            </Text>

            {/* Métricas: el mismo componente reutilizado con props distintas */}
            <View style={styles.metricas}>
                <MetricCard etiqueta="Unidades" valor={resumen.unidades} />
                <MetricCard etiqueta="Mantenimientos" valor={resumen.mantenimientos} />
            </View>
            <View style={styles.metricas}>
                <MetricCard etiqueta="Unidades activas" valor={resumen.unidadesActivas} />
                <MetricCard etiqueta="Sin mantenimientos" valor={resumen.sinMantenimientos} />
            </View>
            <View style={styles.metricas}>
                <MetricCard etiqueta="Costo activo (USD)" valor={resumen.costoTotal} />
            </View>

            <Text style={styles.subtitulo}>Módulos disponibles</Text>

            {/* Link + asChild: toda la tarjeta Pressable se vuelve el enlace */}
            <Link href="/unidades" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <View style={styles.botonFila}>
                        <Text style={styles.botonTitulo}>Catálogo de Unidades</Text>
                        <View style={styles.flecha} />
                    </View>
                    <Text style={styles.botonSub}>Registrar, editar y eliminar unidades (local)</Text>
                </Pressable>
            </Link>

            <Link href="/mantenimientos" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <View style={styles.botonFila}>
                        <Text style={styles.botonTitulo}>Órdenes de Taller</Text>
                        <View style={styles.flecha} />
                    </View>
                    <Text style={styles.botonSub}>Crear, editar y eliminar órdenes (relación 1:N, local)</Text>
                </Pressable>
            </Link>

            <Link href="/remoto" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <View style={styles.botonFila}>
                        <Text style={styles.botonTitulo}>Datos persistidos (API)</Text>
                        <View style={styles.flecha} />
                    </View>
                    <Text style={styles.botonSub}>Requiere iniciar sesión (JWT) · Spring Boot + PostgreSQL</Text>
                </Pressable>
            </Link>

            <Link href="/diagnostico" asChild>
                <Pressable style={styles.boton} accessibilityRole="link">
                    <View style={styles.botonFila}>
                        <Text style={styles.botonTitulo}>Diagnóstico API</Text>
                        <View style={styles.flecha} />
                    </View>
                    <Text style={styles.botonSub}>Probar la conexión Android → Spring Boot (/api/health)</Text>
                </Pressable>
            </Link>

            <Link href="/ayuda" asChild>
                <Pressable style={styles.botonSuave} accessibilityRole="link">
                    <Text style={styles.botonTitulo}>Laboratorio y Casos Límite</Text>
                </Pressable>
            </Link>

            <Text style={styles.aviso}>
                Unidades y Órdenes de Taller usan estado compartido en memoria (se reinicia al
                recargar). El catálogo remoto consulta la API REST de Spring Boot.
            </Text>
            <Text style={styles.pie}>UnidadEquipo (1) → Mantenimiento (N)</Text>
            <Text style={styles.capas}>Guía 13 · dominio · infra (local + http) · hooks · pantallas</Text>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    contenido: { paddingHorizontal: 18, paddingTop: 24, paddingBottom: 42 },
    nodo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderColor: PALETTE.borde,
        borderRadius: 99,
        paddingHorizontal: 10,
        paddingVertical: 4,
        marginBottom: 14,
    },
    nodoPunto: { width: 8, height: 8, borderRadius: 4, backgroundColor: PALETTE.lima },
    nodoTexto: { color: PALETTE.secundario, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
    etiqueta: { fontSize: 12, fontWeight: '800', color: PALETTE.acento, letterSpacing: 1 },
    titulo: { marginTop: 8, fontSize: 28, fontWeight: '800', color: PALETTE.principal },
    descripcion: { marginTop: 10, lineHeight: 22, color: PALETTE.secundario },
    metricas: { flexDirection: 'row', gap: 12, marginTop: 12 },
    subtitulo: {
        marginTop: 26,
        marginBottom: 12,
        color: PALETTE.principal,
        fontSize: 18,
        fontWeight: '800',
        letterSpacing: 1,
        textTransform: 'uppercase',
    },
    boton: {
        backgroundColor: PALETTE.superficie,
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: PALETTE.borde,
        marginBottom: 11,
    },
    botonFila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    botonTitulo: { color: PALETTE.principal, fontSize: 16, fontWeight: '800' },
    botonSub: { color: PALETTE.secundario, marginTop: 6, lineHeight: 20 },
    flecha: {
        width: 9,
        height: 9,
        borderRightWidth: 2,
        borderTopWidth: 2,
        borderColor: PALETTE.lima,
        transform: [{ rotate: '45deg' }],
    },
    botonSuave: {
        backgroundColor: PALETTE.acentoClaro,
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: PALETTE.acento,
    },
    aviso: { marginTop: 24, lineHeight: 20, color: PALETTE.acento, fontSize: 13 },
    capas: { marginTop: 6, textAlign: 'center', color: PALETTE.secundario, fontSize: 11 },
    pie: { marginTop: 10, textAlign: 'center', color: PALETTE.lima, fontWeight: '700', fontSize: 12 },
});
