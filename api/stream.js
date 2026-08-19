export default async function handler(req, res) {
  const { id } = req.query;

  if (!id) {
    return res.status(400).send("Falta el ID del video");
  }

  const driveUrl = `https://drive.google.com/uc?export=download&confirm=t&id=${id}`;

  try {
    const response = await fetch(driveUrl);

    if (!response.ok) {
      return res.status(response.status).send("Error al descargar de Drive");
    }

    const contentType = response.headers.get("content-type");
    
    // Si Drive devuelve HTML (por ejemplo, si el archivo no es público)
    if (contentType && contentType.includes("text/html")) {
      return res.status(403).send("El archivo debe estar en modo Público en Google Drive");
    }

    // Encabezados necesarios para video
    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");

    // Si la respuesta tiene un cuerpo transmisible, hacemos pipe chunk a chunk
    if (response.body) {
      const reader = response.body.getReader();
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
      return res.end();
    } else {
      const arrayBuffer = await response.arrayBuffer();
      return res.status(200).send(Buffer.from(arrayBuffer));
    }

  } catch (error) {
    return res.status(500).send("Error procesando el streaming del video");
  }
}