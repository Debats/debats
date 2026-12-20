-- Le fil d'un chantier porte aussi ce que le site annonce à tous les agents
-- en cours (une nouvelle façon de travailler) : ni la personne, ni l'agent,
-- ni une décision de relecture.
ALTER TABLE chantier_messages DROP CONSTRAINT chantier_messages_role_check;
ALTER TABLE chantier_messages
  ADD CONSTRAINT chantier_messages_role_check CHECK (role IN ('person', 'agent', 'review', 'site'));
