import { t } from "../data/messages.js";
import React from 'react';
import { registeredHelperId } from '../data/helperDashboard.js';

const availableForWork = (workflow, id) =>
  workflow.team.find(member => member.id === id)?.active ?? workflow.helper.available ?? true;

export default function HelperAvailability({ workflow, setWorkflow }) {
  const helperId = workflow.helper.id || registeredHelperId;
  const available = availableForWork(workflow, helperId);

  function toggle() {
    setWorkflow(current => {
      const next = !availableForWork(current, helperId);
      return {
        ...current,
        helper: { ...current.helper, available: next },
        team: current.team.map(member => member.id === helperId ? { ...member, active: next } : member),
      };
    });
  }

  return <button type="button" className="helper-availability" role="switch" aria-label={t("Available for work")} aria-checked={available} onClick={toggle}>
    {t(available ? 'Available for work' : 'Unavailable for work')}
    <span className="helper-availability-knob" aria-hidden="true" />
  </button>;
}
