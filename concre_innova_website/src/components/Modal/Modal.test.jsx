import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import Modal from "./Modal";

/**
 * Formulario minimo dentro de un modal cuyo onClose es una funcion nueva en
 * cada render, tal como lo usan varias pantallas administrativas.
 */
function FormularioEnModal() {
  const [valor, setValor] = useState("");
  const [abierto, setAbierto] = useState(true);

  return (
    <Modal open={abierto} title="Editar borrador" onClose={() => setAbierto(false)}>
      <label>
        Nombre
        <input
          type="text"
          value={valor}
          onChange={(event) => setValor(event.target.value)}
        />
      </label>
    </Modal>
  );
}

test("keeps the caret inside the field while typing", () => {
  render(<FormularioEnModal />);

  const campo = screen.getByLabelText("Nombre");
  campo.focus();

  "Novas".split("").forEach((letra, indice) => {
    fireEvent.change(campo, { target: { value: "Novas".slice(0, indice + 1) } });
    expect(document.activeElement).toBe(campo);
  });

  expect(campo).toHaveValue("Novas");
});

test("closes with Escape and returns the focus to the opener", () => {
  const abridor = document.createElement("button");
  document.body.appendChild(abridor);
  abridor.focus();

  render(<FormularioEnModal />);
  expect(screen.getByRole("dialog")).toBeInTheDocument();

  fireEvent.keyDown(document, { key: "Escape" });

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(document.activeElement).toBe(abridor);

  abridor.remove();
});
