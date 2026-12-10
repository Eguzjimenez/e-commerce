import {clearPersonalStorage,sessionIdentity} from "./sessionIdentity";
beforeEach(()=>localStorage.clear());
test("removes private browser stores but preserves a display preference",()=>{
  const keys=["concre_innova_cart","concre_innova_favorites","concre_innova_account_audit","concre_innova_ultima_notificacion"];
  keys.forEach(key=>localStorage.setItem(key,"private"));
  localStorage.setItem("theme","oscuro");
  clearPersonalStorage();
  keys.forEach(key=>expect(localStorage.getItem(key)).toBeNull());
  expect(localStorage.getItem("theme")).toBe("oscuro");
});
test("a token renewal does not change session identity",()=>{
  localStorage.setItem("concre_innova_auth",JSON.stringify({idUsuario:1,loggedAt:"one",token:"old"}));
  const identity=sessionIdentity();
  localStorage.setItem("concre_innova_auth",JSON.stringify({idUsuario:1,loggedAt:"one",token:"renewed"}));
  expect(sessionIdentity()).toBe(identity);
});
