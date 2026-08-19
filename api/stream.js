export default async function handler(req, res) {
  const { id } = req.query;

  if (!id) {
    return res.status(400).send("Falta el ID del video");
  }

  // URL de descarga directa desde Google Drive
  const driveUrl = `https://drive.google.com/uc?export=download&id=${id}`;

  try {
    const response = await fetch(driveUrl);

    // Copiamos los encabezados de video requeridos por el navegador
    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Access-Control-Allow-Origin", "*");

    // Pipe/Stream de los datos del video
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    return res.send(buffer);
  } catch (error) {
    return res.status(500).send("Error al obtener el video de Drive");
  }
}