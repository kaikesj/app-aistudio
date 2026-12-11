import React, { useState, useEffect } from 'react';
import { FreelancerProfile, PricingFactors, ProjectStatus, ProjectTask, Proposal } from './types';
import {
  DEFAULT_INITIAL_PROPOSALS,
  DEFAULT_PRICING,
  DEFAULT_PROFILE,
  getStoredPricing,
  getStoredProfile,
  getStoredProjects,
  getStoredProposals,
  saveStoredPricing,
  saveStoredProfile,
  saveStoredProjects,
  saveStoredProposals,
} from './utils/storage';
import { INITIAL_PROJECTS } from './data/presets';
import { Sidebar, TopBar, NavTab } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { ProposalGenerator } from './components/ProposalGenerator';
import { PricingCalculator } from './components/PricingCalculator';
import { NegotiationBot } from './components/NegotiationBot';
import { ContractGenerator } from './components/ContractGenerator';
import { ProjectKanban } from './components/ProjectKanban';
import { ProfileSettings } from './components/ProfileSettings';

export function App() {
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [profile, setProfile] = useState<FreelancerProfile>(getStoredProfile);
  const [projects, setProjects] = useState<ProjectTask[]>(getStoredProjects);
  const [proposals, setProposals] = useState<Proposal[]>(getStoredProposals);
  const [pricing, setPricing] = useState<PricingFactors>(getStoredPricing);

  const [copiedPix, setCopiedPix] = useState(false);
  const [isAddProjectModalOpen, setIsAddProjectModalOpen] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  useEffect(() => {
    saveStoredProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveStoredProjects(projects);
  }, [projects]);

  useEffect(() => {
    saveStoredProposals(proposals);
  }, [proposals]);

  useEffect(() => {
    saveStoredPricing(pricing);
  }, [pricing]);

  const handleCopyPix = () => {
    navigator.clipboard.writeText(profile.pixKey);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2500);
  };

  const handleSaveProposal = (newProposal: Proposal) => {
    setProposals([newProposal, ...proposals]);
  };

  const handleDeleteProposal = (id: string) => {
    setProposals(proposals.filter((p) => p.id !== id));
  };

  const handleConvertToProject = (proposal: Proposal) => {
    const newProject: ProjectTask = {
      id: `proj-${Date.now()}`,
      title: proposal.projectTitle,
      client: proposal.clientName,
      value: proposal.investment,
      status: 'in_progress',
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      category: proposal.category,
      notes: `Convertido da proposta ${proposal.projectTitle}.`,
      createdAt: new Date().toISOString().split('T')[0],
    };

    setProjects([newProject, ...projects]);
    setProposals(
      proposals.map((p) => (p.id === proposal.id ? { ...p, status: 'approved' } : p))
    );
    setCurrentTab('kanban');
  };

  const handleAddProject = (newProject: ProjectTask) => {
    setProjects([newProject, ...projects]);
  };

  const handleUpdateProjectStatus = (id: string, newStatus: ProjectStatus) => {
    setProjects(projects.map((p) => (p.id === id ? { ...p, status: newStatus } : p)));
  };

  const handleDeleteProject = (id: string) => {
    setProjects(projects.filter((p) => p.id !== id));
  };

  const handleExportData = () => {
    const backupData = {
      profile,
      projects,
      proposals,
      pricing,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `freelancebot-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.profile) setProfile(parsed.profile);
        if (parsed.projects) setProjects(parsed.projects);
        if (parsed.proposals) setProposals(parsed.proposals);
        if (parsed.pricing) setPricing(parsed.pricing);
        setImportMessage('Backup restaurado com sucesso.');
      } catch {
        setImportMessage('Arquivo inválido. Selecione um JSON exportado pelo aplicativo.');
      }
      setTimeout(() => setImportMessage(null), 4000);
    };
    reader.readAsText(file);
  };

  const handleResetData = () => {
    localStorage.clear();
    setProfile(DEFAULT_PROFILE);
    setProjects(INITIAL_PROJECTS);
    setProposals(DEFAULT_INITIAL_PROPOSALS);
    setPricing(DEFAULT_PRICING);
    setImportMessage('Dados padrão restaurados.');
    setTimeout(() => setImportMessage(null), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans">
      <Sidebar currentTab={currentTab} onSelectTab={setCurrentTab} profile={profile} />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          profile={profile}
          onCopyPix={handleCopyPix}
          copiedPix={copiedPix}
        />

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {currentTab === 'dashboard' && (
            <Dashboard
              profile={profile}
              projects={projects}
              proposals={proposals}
              pricing={pricing}
              onNavigate={setCurrentTab}
              onOpenNewProject={() => setIsAddProjectModalOpen(true)}
            />
          )}

          {currentTab === 'proposals' && (
            <ProposalGenerator
              profile={profile}
              proposals={proposals}
              onSaveProposal={handleSaveProposal}
              onConvertToProject={handleConvertToProject}
              onDeleteProposal={handleDeleteProposal}
            />
          )}

          {currentTab === 'calculator' && (
            <PricingCalculator
              profile={profile}
              pricing={pricing}
              onSavePricing={setPricing}
              onUsePriceInProposal={() => setCurrentTab('proposals')}
            />
          )}

          {currentTab === 'bot' && <NegotiationBot profile={profile} />}

          {currentTab === 'contracts' && <ContractGenerator profile={profile} />}

          {currentTab === 'kanban' && (
            <ProjectKanban
              projects={projects}
              onAddProject={handleAddProject}
              onUpdateProjectStatus={handleUpdateProjectStatus}
              onDeleteProject={handleDeleteProject}
              isAddModalOpen={isAddProjectModalOpen}
              setIsAddModalOpen={setIsAddProjectModalOpen}
            />
          )}

          {currentTab === 'settings' && (
            <ProfileSettings
              profile={profile}
              onSaveProfile={setProfile}
              onExportData={handleExportData}
              onImportData={handleImportData}
              onResetData={handleResetData}
              importMessage={importMessage}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
