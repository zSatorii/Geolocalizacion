const { Client } = require('@googlemaps/google-maps-services-js');

const mapsClient = new Client({});

// GEOCODIFICACIÓN: Dirección → Coordenadas
app.post('/api/geocodificar', async (req, res) => {
try {
const respuesta = await mapsClient.geocode({
params: {
address: req.body.direccion,
key: process.env.GOOGLE_MAPS_API_KEY
}
});

const resultado = respuesta.data.results[0];
const ubicacion = resultado.geometry.location;

res.json({
exito: true,
direccion: resultado.formatted_address,
coordenadas: {
latitud: ubicacion.lat,
longitud: ubicacion.lng
}
});
} catch (error) {
res.status(500).json({ error: error.message });
}
});

// GEOCODIFICACIÓN INVERSA: Coordenadas → Dirección
app.post('/api/geocodificar-inversa', async (req, res) => {
try {
const { latitud, longitud } = req.body;

const respuesta = await mapsClient.reverseGeocode({
params: {
latlng: { lat: latitud, lng: longitud },
key: process.env.GOOGLE_MAPS_API_KEY
}
});

const direccion = respuesta.data.results[0].formatted_address;

res.json({
exito: true,
direccion
});
} catch (error) {
res.status(500).json({ error: error.message });
}
});

// CALCULAR DISTANCIA ENTRE DOS PUNTOS
app.post('/api/calcular-distancia', async (req, res) => {
try {
const { origen, destino } = req.body;

const respuesta = await mapsClient.distancematrix({
params: {
origins: [origen],
destinations: [destino],
key: process.env.GOOGLE_MAPS_API_KEY
}
});

const elemento = respuesta.data.rows[0].elements[0];

res.json({
exito: true,
distancia: elemento.distance.text,
duracion: elemento.duration.text
});
} catch (error) {
res.status(500).json({ error: error.message });
}
});

// AGREGAR UBICACIÓN AL MODELO DE USUARIO
const usuarioConUbicacion = new mongoose.Schema({
nombre: String,
email: String,
ubicacion: {
type: {
type: String,
enum: ['Point'],
default: 'Point'
},
coordinates: {
type: [Number], // [longitud, latitud]
required: true
}
}
});

// Índice geoespacial para búsquedas por proximidad
usuarioConUbicacion.index({ ubicacion: '2dsphere' });

// BUSCAR USUARIOS CERCANOS
app.get('/api/usuarios/cercanos', async (req, res) => {
try {
const { latitud, longitud, radio } = req.query;

const usuarios = await Usuario.find({
ubicacion: {
$near: {
$geometry: {
type: 'Point',
coordinates: [parseFloat(longitud), parseFloat(latitud)]
},
$maxDistance: parseInt(radio) // en metros
}
}
});

res.json({
exito: true,
total: usuarios.length,
datos: usuarios
});
} catch (error) {
res.status(500).json({ error: error.message });
}
});