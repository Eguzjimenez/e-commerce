import { useEffect, useState } from "react";
import { isPrivateFile, loadImageSource, releaseImageSource } from "../../services/privateFileService";

function useImageSource(src) {
  const [loaded, setLoaded] = useState(null);
  useEffect(() => {
    if (!isPrivateFile(src)) return undefined;
    const controller = new AbortController();
    let active = true;
    let objectUrl;
    setLoaded(null);
    loadImageSource(src, controller.signal).then((url) => {
      objectUrl = url;
      if (active) setLoaded({ src, url });
      else releaseImageSource(url);
    }).catch(() => { /* Show the accessible alt text when access is denied. */ });
    return () => { active = false; controller.abort(); releaseImageSource(objectUrl); };
  }, [src]);
  return isPrivateFile(src) ? (loaded?.src === src ? loaded.url : undefined) : src;
}

export default function PrivateImage({ src, alt, ...props }) {
  return <img {...props} alt={alt} src={useImageSource(src)} />;
}

export function PrivateFileLink({ href, children, ...props }) {
  return <a {...props} href={useImageSource(href)}>{children}</a>;
}
