// Projeção usada em todo o projeto: sinusoidal centrada na França, em km (mesma do UK).
// (equiretangular fixa deformaria ±8% entre Dunkerque e a Córsega; a sinusoidal mantém a forma do Hexagone)
// x cresce para leste, z cresce para sul (norte = -z, como no three.js visto de cima).
export const PROJ = { tipo: 'sinusoidale', LON0: 2.5, LAT0: 46.5, KM: 111.32, KZ: 110.57 };
export const BBOX = { x0: -640, x1: 600, z0: -560, z1: 600 };
const RAD = Math.PI / 180;
export const proj = (lon, lat) => [(lon - PROJ.LON0) * PROJ.KM * Math.cos(lat * RAD), (PROJ.LAT0 - lat) * PROJ.KZ];
export const desproj = (x, z) => { const lat = PROJ.LAT0 - z / PROJ.KZ; return [x / (PROJ.KM * Math.cos(lat * RAD)) + PROJ.LON0, lat]; };
