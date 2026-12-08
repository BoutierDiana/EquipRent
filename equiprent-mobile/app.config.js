// Guía 15: configuración dinámica. Parte de app.json y solo agrega lo que depende del PERFIL de compilación.
//
// Android bloquea HTTP sin cifrar ("cleartext") en las compilaciones release.
// - development / preview: se permite HTTP para las prácticas locales que usan una IP de la PC.
// - production (AAB para Google Play): HTTP queda BLOQUEADO; el backend debe usar HTTPS.
// EAS define EAS_BUILD_PROFILE durante la compilación. En local (expo start) no existe y se
// permite HTTP, igual que en desarrollo.
module.exports = ({ config }) => {
    const perfil = process.env.EAS_BUILD_PROFILE ?? 'development';
    const nube = perfil === 'nube' || process.env.EQUIPRENT_VARIANTE === 'nube';
    const permitirHttp = !nube && perfil !== 'production' && !process.env.EXPO_PUBLIC_API_URL?.startsWith('https://');
    const app = nube ? {
        ...config,
        name: 'EquipRent Nube',
        version: '1.1.0',
        owner: 'sebasss1234',
        slug: 'equiprent-nube',
        scheme: 'equiprent-nube',
        android: { ...config.android, package: 'bo.upsa.equiprent.mobile.nube' },
        extra: { ...config.extra, eas: { projectId: '5b65c241-f680-49d4-a7f4-a12a61ef6d99' } },
    } : config;

    return {
        ...app,
        plugins: [
            ...(app.plugins ?? []),
            ['expo-build-properties', { android: { usesCleartextTraffic: permitirHttp } }],
        ],
        extra: {
            ...(app.extra ?? {}),
            perfilCompilacion: perfil,
        },
    };
};
