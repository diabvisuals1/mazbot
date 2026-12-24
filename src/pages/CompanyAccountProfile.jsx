import { t } from "../data/messages.js";
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandIcon } from '../components/BrandVisual.jsx';
import HelperDashboardIcon from '../components/HelperDashboardIcon.jsx';
import HelperPortrait from '../components/HelperPortrait.jsx';
import ProfileRolePicker, { ProfileRoleBadge, profileRoleCharacter } from '../components/ProfileRolePicker.jsx';
import { useApp } from '../context/ScreenContext.jsx';
import { companyRequestGroup, companyRequestStates, companyTeam } from '../data/companyWorkspace.js';
import { verificationState } from '../data/helperDashboard.js';
import { profilePortrait } from '../data/helperPortrait.js';
import { ProfileAccountDetails, ProfileAccountLinks } from './ProfileAccountSections.jsx';

const companyActions = [
  ['Bookings', 'calendar', '/company/bookings'],
  ['Active services', 'clock', '/company/active'],
  ['Team capacity', 'team', '/company/capacity'],
  ['Messages', 'chat', '/company/messages'],
  ['Performance', 'wallet', '/company/analytics'],
  ['Issue management', 'shield', '/company/issues'],
];
const dashboardIcons = new Set(['team', 'chat']);

function CompanyVerificationCard({ company }) {
  const status = verificationState(company.verification);
  const tone = status === 'Verified' ? 'verified' : status === 'Under review' ? 'pending' : 'requires-action';
  const description = {
    'Not submitted': 'Prepare your registration documents',
    'Under review': 'Your documents are ready for review',
    'Additional information required': 'Review the documents you submitted',
    'Verification unsuccessful': 'Review the requirements and try again',
    Verified: 'Business verification is complete',
  }[status];
  return <Link className={`company-profile-verification ${tone}`} to="/company/verification">
    <span className="company-profile-shield"><BrandIcon name="shield" /></span>
    <span><strong>{t("Business verification")}</strong><small>{t(description)}</small></span>
    <span className="company-profile-status">{t(status)}</span>
    <BrandIcon name="chevron" />
  </Link>;
}

function CompanyTeamPreview({ team, requests }) {
  const portraits = team.slice(0, 4);
  return <section className="company-profile-overview" aria-label={t("Team and booking requests")}>
    <Link className="company-profile-roster" to="/company/helpers">
      <span className="company-profile-overview-heading"><strong>{t("Team roster")}</strong><BrandIcon name="arrow" /></span>
      {team.length ? <span className="company-profile-portraits" aria-hidden="true">
        {portraits.map(member => <HelperPortrait key={member.id} name={member.name} photo={profilePortrait(member)} loading="lazy" />)}
        {team.length > portraits.length && <span>+{t(team.length - portraits.length)}</span>}
      </span> : <span className="company-profile-empty-team"><HelperDashboardIcon name="team" /></span>}
      <small>{t(team.length ? `${team.length} ${team.length === 1 ? 'helper' : 'helpers'}` : 'Add your first helper')}</small>
    </Link>
    <Link className="company-profile-requests" to="/company/requests">
      <span className="company-profile-overview-heading"><strong>{t("Requests")}</strong><BrandIcon name="arrow" /></span>
      <strong className="company-profile-request-count">{requests}</strong><small>{t("Open ")}{t(requests === 1 ? 'request' : 'requests')}</small>
    </Link>
  </section>;
}

export default function CompanyAccountProfile() {
  const app = useApp();
  const { company } = app.workflow;
  const [characterDraft, setCharacterDraft] = useState(null);
  const character = profileRoleCharacter(company.characterRole, company.gender);
  const name = company.name || 'Your company';
  const team = companyTeam(app.workflow);
  const requests = app.bookings.filter(booking => companyRequestStates.includes(booking.status) && companyRequestGroup(booking) !== 'Expired').length;
  const services = [...new Set(team.flatMap(member => member.services || []))];

  function saveCharacter(event) {
    event.preventDefault();
    app.setWorkflow(current => ({ ...current, company: { ...current.company, ...characterDraft } }));
    setCharacterDraft(null);
    app.setToast('Profile saved');
  }

  return <main className="persona-account-profile company-account-profile" aria-label={t("Company profile")}>
    <section className="company-profile-identity" aria-labelledby="company-account-name">
      <div className="company-profile-identity-top">
        <div className="profile-avatar-stack">
          <img data-morph="me" className="company-profile-logo" src={company.avatar || '/assets/roles-company.svg'} alt="" />
          <ProfileRoleBadge character={character} />
        </div>
        <Link to="/company/profile" aria-label={t("Edit company information")}><BrandIcon name="edit" />{t(" Edit details")}</Link>
      </div>
      <h2 id="company-account-name" dir="auto">{t(name)}</h2>
      <p><BrandIcon name="pin" /><span dir="auto">{t(company.area || 'Add your service areas')}</span></p>
      <button type="button" className="company-profile-character-toggle" aria-expanded={!!characterDraft} onClick={() => {
        setCharacterDraft(draft => draft ? null : { gender: company.gender || '', characterRole: company.characterRole || '' });
      }}><BrandIcon name="person" />{t('Profile character')}<BrandIcon name={characterDraft ? 'close' : 'down'} /></button>
      {characterDraft && <form className="company-profile-character-editor" onSubmit={saveCharacter}>
        <ProfileRolePicker gender={characterDraft.gender} profession={characterDraft.characterRole}
          onGenderChange={gender => setCharacterDraft(current => ({ ...current, gender }))}
          onProfessionChange={characterRole => setCharacterDraft(current => ({ ...current, characterRole }))}
          characterOnly />
        <div className="company-profile-character-actions">
          <button type="button" onClick={() => setCharacterDraft(null)}>{t('Cancel')}</button>
          <button type="submit">{t('Save changes')}</button>
        </div>
      </form>}
    </section>
    <CompanyVerificationCard company={company} />
    <CompanyTeamPreview team={team} requests={requests} />
    <section className="persona-profile-panel company-profile-operations" aria-labelledby="company-account-operations">
      <h2 id="company-account-operations">{t("Operations")}</h2>
      <div>{companyActions.map(([label, icon, path]) => <Link key={path} to={path}>
        <span>{dashboardIcons.has(icon) ? <HelperDashboardIcon name={icon} size={17} /> : <BrandIcon name={icon} />}</span><strong>{t(label)}</strong>
      </Link>)}</div>
    </section>
    <ProfileAccountDetails title={t("Business details")} description={t(company.bio)} fields={[
      ['Registration number', company.registration], ['Service areas', company.area], ['Contact phone', company.phone],
      ['Contact email', company.email],
    ]} />
    {services.length > 0 && <section className="persona-profile-panel company-profile-services" aria-labelledby="company-account-services">
      <h2 id="company-account-services">{t("Team services")}</h2><ul>{services.map(service => <li key={service}>{t(service)}</li>)}</ul>
    </section>}
    <ProfileAccountLinks onLogout={app.logout} />
  </main>;
}
