import { memo } from 'react';

import type { TProjectGroup } from '../../../../../app/routeMetadata';
import { PROJECT_GROUPS } from '../../../../../app/routeMetadata';
import { appT } from '../../../../../app/translations';
import { PROJECT_CARD_ORDER, projectsOf } from '../../projectGroups';
import { welcomeT } from '../../translations';
import { SectionHead } from '../common/SectionHead';
import { ProjectCard } from './ProjectCard';

const COUNT_PAD_SIZE = 2;

const ProjectGroup = memo(({ group }: { readonly group: TProjectGroup }) => {
  const entries = projectsOf(group);

  return (
    <div className="mt-14 first:mt-0 md:mt-20" data-testid={`project-group-${group}`}>
      <div className="mb-6 flex items-center gap-4 md:mb-8">
        <h3 className="shrink-0 text-[20px] font-medium tracking-tight text-landing-fg md:text-[24px]">
          {appT.projectGroups[group]}
        </h3>
        <span className="shrink-0 font-mono text-[11px] text-landing-fg-faint">
          {String(entries.length).padStart(COUNT_PAD_SIZE, '0')}
        </span>
        <span className="section-rule" />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-7">
        {entries.map(entry => {
          const content = welcomeT.projects.entries[entry.id];
          if (!content) {
            return null;
          }
          return (
            <ProjectCard
              key={entry.id}
              id={entry.id}
              route={entry.route}
              fx={entry.fx}
              content={content}
              index={PROJECT_CARD_ORDER.indexOf(entry)}
            />
          );
        })}
      </div>
    </div>
  );
});

const ProjectsComponent = () => (
  <section
    id="projects"
    className="relative mx-auto max-w-[var(--container-narrow)] scroll-mt-16 px-6 py-16 md:px-12 md:pb-20 md:pt-[120px] print:hidden"
  >
    <SectionHead
      number={welcomeT.projects.sectionNumber}
      kicker={welcomeT.projects.sectionKicker}
      title={welcomeT.projects.sectionTitle}
    />

    {PROJECT_GROUPS.map(group => (
      <ProjectGroup key={group} group={group} />
    ))}
  </section>
);

export const Projects = memo(ProjectsComponent);
