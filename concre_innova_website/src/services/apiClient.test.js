import { request } from "./apiClient";

function createResponse({
  ok = true,
  status = 200,
  statusText = "OK",
  body = "",
} = {}) {
  return {
    ok,
    status,
    statusText,
    text: jest.fn().mockResolvedValue(body),
  };
}

beforeEach(() => {
  jest.restoreAllMocks();
  localStorage.clear();
  global.fetch = jest.fn();
});

test("returns parsed JSON for a successful response", async () => {
  fetch.mockResolvedValue(
    createResponse({ body: JSON.stringify({ exitoso: true }) })
  );

  await expect(request("/api/test")).resolves.toEqual({ exitoso: true });
});

test("returns null for a successful empty response", async () => {
  fetch.mockResolvedValue(createResponse({ status: 204 }));

  await expect(request("/api/test")).resolves.toBeNull();
});

test("preserves a successful non-JSON response as text", async () => {
  fetch.mockResolvedValue(createResponse({ body: "respuesta de texto" }));

  await expect(request("/api/test")).resolves.toBe("respuesta de texto");
});

test("throws the backend message and status for a server error", async () => {
  fetch.mockResolvedValue(
    createResponse({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
      body: JSON.stringify({ message: "No fue posible completar la solicitud." }),
    })
  );

  await expect(request("/api/test")).rejects.toMatchObject({
    message: "No fue posible completar la solicitud.",
    status: 500,
  });
});

test("returns a clear message for a network connection failure", async () => {
  fetch.mockRejectedValue(new TypeError("Failed to fetch"));

  await expect(request("/api/test")).rejects.toThrow(
    "No fue posible conectar con el servidor. Verifica tu conexión e intenta nuevamente."
  );
});

test("preserves request cancellation errors", async () => {
  const cancellationError = new DOMException(
    "The operation was aborted.",
    "AbortError"
  );
  fetch.mockRejectedValue(cancellationError);

  await expect(request("/api/test")).rejects.toBe(cancellationError);
});

test("clears the stored session after an authenticated 401 response", async () => {
  localStorage.setItem(
    "concre_innova_auth",
    JSON.stringify({ idUsuario: 17, idRol: 3, token: "expired" })
  );
  const authChangeListener = jest.fn();
  window.addEventListener("authchange", authChangeListener);
  fetch.mockResolvedValue(
    createResponse({
      ok: false,
      status: 401,
      statusText: "Unauthorized",
      body: JSON.stringify({ message: "La sesion expiro." }),
    })
  );

  await expect(request("/api/Carrito/mis-pedidos")).rejects.toMatchObject({
    status: 401,
  });

  expect(localStorage.getItem("concre_innova_auth")).toBeNull();
  expect(authChangeListener).toHaveBeenCalledTimes(1);
  window.removeEventListener("authchange", authChangeListener);
});

function setSession(id) {
  localStorage.setItem("concre_innova_auth", JSON.stringify({idUsuario:id,idRol:3,token:`token-${id}`,loggedAt:`login-${id}`}));
}
test("does not deliver another account's delayed private response", async () => {
  setSession(1);
  let finish;
  fetch.mockReturnValue(new Promise(resolve => { finish=resolve; }));
  const pending=request("/api/Users/info/me");
  const assertion=expect(pending).rejects.toMatchObject({name:"AbortError"});
  setSession(2);
  finish(createResponse({body:JSON.stringify({correo:"private@example.test"})}));
  await assertion;
  expect(JSON.parse(localStorage.getItem("concre_innova_auth")).idUsuario).toBe(2);
});
test("a delayed refresh cannot restore an account after logout", async () => {
  setSession(1);
  let finish;
  let started;
  const refreshStarted=new Promise(resolve=>{started=resolve;});
  fetch.mockResolvedValueOnce(createResponse({ok:false,status:401})).mockImplementationOnce(()=>{
    started(); return new Promise(resolve=>{finish=resolve;});
  });
  const pending=request("/api/Users/info/me");
  const assertion=expect(pending).rejects.toMatchObject({name:"AbortError"});
  await refreshStarted;
  localStorage.removeItem("concre_innova_auth");
  finish({ok:true,json:async()=>({token:"renewed"})});
  await assertion;
  expect(localStorage.getItem("concre_innova_auth")).toBeNull();
});
test("an old 401 cannot log out a newly authenticated account", async () => {
  setSession(1);
  let finish;
  fetch.mockReturnValue(new Promise(resolve=>{finish=resolve;}));
  const pending=request("/api/Users/info/me");
  const assertion=expect(pending).rejects.toMatchObject({name:"AbortError"});
  setSession(2);
  finish(createResponse({ok:false,status:401}));
  await assertion;
  expect(JSON.parse(localStorage.getItem("concre_innova_auth")).idUsuario).toBe(2);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("retries a protected request within the same refreshed session", async () => {
  setSession(1);
  fetch.mockResolvedValueOnce(createResponse({ok:false,status:401}))
    .mockResolvedValueOnce({ok:true,json:async()=>({token:"renewed"})})
    .mockResolvedValueOnce(createResponse({body:'{"ok":true}'}));
  await expect(request("/api/private")).resolves.toEqual({ok:true});
  expect(fetch.mock.calls[2][1].headers.Authorization).toBe("Bearer renewed");
});
test("does not retry an old operation as a different account after refresh", async () => {
  setSession(1);
  const store=Storage.prototype.setItem;
  jest.spyOn(Storage.prototype,"setItem").mockImplementation(function(key,value) {
    store.call(this,key,value);
    if(key==="concre_innova_auth" && value.includes("renewed")) queueMicrotask(()=>setSession(2));
  });
  fetch.mockResolvedValueOnce(createResponse({ok:false,status:401}))
    .mockResolvedValueOnce({ok:true,json:async()=>({token:"renewed"})})
    .mockResolvedValueOnce(createResponse());
  await expect(request("/api/private-operation",{method:"POST"})).rejects.toMatchObject({name:"AbortError"});
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(JSON.parse(localStorage.getItem("concre_innova_auth")).idUsuario).toBe(2);
});
