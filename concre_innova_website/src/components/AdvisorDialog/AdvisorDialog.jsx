import Modal from "../Modal/Modal";
import SmartAdvisor from "../../pages/SmartAdvisor/SmartAdvisor";
import "./AdvisorDialog.css";

export default function AdvisorDialog({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title="Asesor inteligente">
      {open && (
        <div className="advisor-in-modal">
          <SmartAdvisor />
        </div>
      )}
    </Modal>
  );
}
