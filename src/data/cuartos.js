// Cuartos de la casa que se pueden llevar al armador: [pieza, x, z, giro]. En cm desde el centro.
const cuarto = { ancho: 4, largo: 3.5, alto: 2.6 };
export const CUARTOS = {
  sala: { cuarto, items: [['siesta', 0, -132], ['sobremesa', 0, -20], ['domingo', 140, 0, 3], ['rincon', -150, -145]] },
  comedor: { cuarto, items: [['merienda', 0, 0], ['charla', -45, 62, 2], ['charla', 45, 62, 2], ['charla', -45, -62], ['charla', 45, -62], ['cafecito', 165, -145], ['luna', 0, 0]] },
  recamara: { cuarto, items: [['sueno', 0, -65], ['vela', -112, -150], ['vela', 112, -150], ['luciernaga', -112, -150], ['luciernaga', 112, -150], ['ratito', -130, 80], ['mirada', 197, 90, 3]] },
};
