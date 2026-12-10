export default async function handler(req, res) {
  const { id } = req.query;

  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    return res.status(400).send("ID de video inválido o faltante");
  }

  const driveUrl = `https://drive.google.com/uc?export=download&confirm=t&id=${id}`;
  const controller = new AbortController();

  // Aborta la descarga desde Drive si el visitante cierra la pestaña o cambia de video
  req.on("close", () => {
    if (!res.writableEnded) {
      controller.abort();
    }
  });

  try {
    const fetchHeaders = {};
    if (req.headers.range) {
      fetchHeaders.Range = req.headers.range;
    }

    const response = await fetch(driveUrl, {
      headers: fetchHeaders,
      signal: controller.signal,
    });

    if (!response.ok) {
      return res.status(response.status).send("Error al descargar de Drive");
    }

    const contentType = response.headers.get("content-type") || "";

    // Si Drive devuelve HTML (por ejemplo, si el archivo no es público)
    if (contentType.includes("text/html")) {
      return res.status(403).send("El archivo debe estar en modo Público en Google Drive");
    }

    // Encabezados necesarios para streaming y seeking de video
    res.setHeader("Content-Type", contentType.startsWith("video/") ? contentType : "video/mp4");
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Access-Control-Allow-Origin", "*");

    const contentLength = response.headers.get("content-length");
    if (contentLength) {
      res.setHeader("Content-Length", contentLength);
    }

    const contentRange = response.headers.get("content-range");
    if (contentRange) {
      res.setHeader("Content-Range", contentRange);
    }

    if (response.status === 200) {
      res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800");
      res.setHeader("Vercel-CDN-Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    } else {
      res.setHeader("Cache-Control", "public, max-age=86400");
    }

    res.status(response.status);

    if (response.body) {
      const reader = response.body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done || controller.signal.aborted) break;
          res.write(Buffer.from(value));
        }
      } finally {
        reader.releaseLock();
      }
      return res.end();
    }

    const arrayBuffer = await response.arrayBuffer();
    return res.send(Buffer.from(arrayBuffer));
  } catch (error) {
    if (error.name === "AbortError" || controller.signal.aborted) {
      return res.end();
    }
    return res.status(500).send("Error procesando el streaming del video");
  }
}
