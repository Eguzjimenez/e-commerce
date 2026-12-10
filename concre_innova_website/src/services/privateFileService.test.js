import { isPrivateFile, loadImageSource } from "./privateFileService";
import { API_BASE_URL } from "./apiClient";

beforeEach(() => { localStorage.clear(); global.fetch = jest.fn(); });
test("never sends a session to another origin", async () => {
  localStorage.setItem("concre_innova_auth", JSON.stringify({ token: "session" }));
  const url = "https://other.example/images/comprobantes/7/file.png";
  expect(isPrivateFile(url)).toBe(false);
  expect(await loadImageSource(url)).toBe(url);
  expect(fetch).not.toHaveBeenCalled();
});
test("requires authentication for private files", async () => {
  await expect(loadImageSource(`${API_BASE_URL}/images/comprobantes/7/file.png`)).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
});
test("fetches private files with bearer authentication and no cache", async () => {
  localStorage.setItem("concre_innova_auth", JSON.stringify({ token: "session" }));
  URL.createObjectURL = jest.fn(() => "blob:private");
  fetch.mockResolvedValue({ ok: true, blob: async () => new Blob(["image"]) });
  expect(await loadImageSource(`${API_BASE_URL}/images/comprobantes/7/file.png`)).toBe("blob:private");
  expect(fetch).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
    headers: { Authorization: "Bearer session" }, cache: "no-store",
  }));
});
