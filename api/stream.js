export default async function handler(req, res) {
  const { id } = req.query;

  if (!id) {
    return res.status(400).send("Falta el ID del video");
  }

  // URL con confirmación de descarga para evitar el antivirus de Google Drive
  const driveUrl = `https://drive.google.com/uc?export=download&confirm=t&id=${id}`;

  try {
    const response = await fetch(driveUrl);

    if (!response.ok) {
      return res.status(response.status).send("Error al descargar de Drive");
    }

    const contentType = response.headers.get("content-type");
    
    // Si Drive devuelve HTML en vez de video (por ejemplo, archivo no público)
    if (contentType && contentType.includes("text/html")) {
      return res.status(403).send("El archivo de Drive debe estar en modo Público (Cualquier persona con el enlace)");
    }

    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    return res.status(200).send(buffer);
  } catch (error) {
    return res.status(500).send("Error interno en el servidor API");
  }
}