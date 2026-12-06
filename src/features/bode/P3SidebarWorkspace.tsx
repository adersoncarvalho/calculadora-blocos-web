'use client';

import React, { useRef, useState } from 'react';

export interface P3SidebarItem {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  group?: 'ferramenta' | 'exercicio';
}

interface P3SidebarWorkspaceProps {
  headerLabel: string;
  items: P3SidebarItem[];
  activeId: string;
  onSelect: (id: string) => void;
  children: React.ReactNode;
}

export const P3SidebarWorkspace: React.FC<P3SidebarWorkspaceProps> = ({
  headerLabel,
  items,
  activeId,
  onSelect,
  children
}) => {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const contentTopRef = useRef<HTMLDivElement | null>(null);

  const handleSelectItem = (id: string) => {
    onSelect(id);
    if (typeof window !== 'undefined') {
      requestAnimationFrame(() => {
        if (contentTopRef.current) {
          const rect = contentTopRef.current.getBoundingClientRect();
          const targetY = Math.max(0, rect.top + window.scrollY - 78);
          window.scrollTo({ top: targetY, behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }
  };

  const activeIdx = items.findIndex(it => it.id === activeId);
  const prevItem = activeIdx > 0 ? items[activeIdx - 1] : null;
  const nextItem = activeIdx >= 0 && activeIdx < items.length - 1 ? items[activeIdx + 1] : null;

  const toolItems = items.filter(it => it.group === 'ferramenta');
  const exerciseItems = items.filter(it => it.group !== 'ferramenta');

  const renderSidebarButton = (item: P3SidebarItem) => {
    const isActive = item.id === activeId;
    const isTool = item.group === 'ferramenta';
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleSelectItem(item.id)}
        aria-current={isActive ? 'true' : undefined}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          width: '100%',
          textAlign: 'left',
          padding: '9px 10px',
          borderRadius: '8px',
          cursor: 'pointer',
          border: isActive
            ? `1.5px solid ${isTool ? '#38bdf8' : '#10b981'}`
            : '1px solid var(--card-border)',
          background: isActive
            ? isTool
              ? 'rgba(56, 189, 248, 0.14)'
              : 'rgba(16, 185, 129, 0.14)'
            : 'var(--code-bg)',
          transition: 'border-color 0.15s ease, background 0.15s ease'
        }}
      >
        <span
          style={{
            minWidth: '30px',
            height: '28px',
            padding: '0 4px',
            borderRadius: '6px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.72rem',
            fontWeight: 800,
            background: isActive
              ? isTool
                ? '#38bdf8'
                : '#10b981'
              : 'var(--card-bg)',
            color: isActive ? '#052e16' : 'var(--text-muted)',
            border: isActive ? 'none' : '1px solid var(--card-border)',
            flexShrink: 0
          }}
        >
          {item.badge}
        </span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontSize: '0.8rem',
              fontWeight: isActive ? 700 : 600,
              color: 'var(--text)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {item.title}
          </div>
          <div
            style={{
              fontSize: '0.7rem',
              color: isActive ? (isTool ? '#38bdf8' : '#34d399') : 'var(--text-muted)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              marginTop: '2px'
            }}
          >
            {item.subtitle}
          </div>
        </div>
        {isActive && (
          <span
            style={{
              color: isTool ? '#38bdf8' : '#34d399',
              fontWeight: 800,
              fontSize: '0.95rem',
              flexShrink: 0
            }}
          >
            ›
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      className="p3-master-detail-grid"
      style={{
        display: 'grid',
        gridTemplateColumns: sidebarOpen ? '305px minmax(0, 1fr)' : 'minmax(0, 1fr)',
        gap: '16px',
        alignItems: 'start'
      }}
    >
      {/* SIDEBAR ESQUERDA FIXA E RETRÁTIL */}
      {sidebarOpen && (
        <aside
          aria-label={headerLabel}
          style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
            borderRadius: '10px',
            padding: '12px',
            position: 'sticky',
            top: '74px',
            maxHeight: 'calc(100vh - 96px)',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: '10px',
              marginBottom: '10px',
              borderBottom: '1px solid var(--card-border)'
            }}
          >
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'var(--text-muted)'
              }}
            >
              {headerLabel} ({items.length})
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              title="Ocultar menu lateral"
              style={{
                padding: '4px 9px',
                borderRadius: '6px',
                background: 'var(--code-bg)',
                border: '1px solid var(--card-border)',
                color: 'var(--text-muted)',
                fontSize: '0.73rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              ⋮ Ocultar
            </button>
          </div>

          <div
            style={{
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '7px',
              paddingRight: '2px'
            }}
          >
            {toolItems.length > 0 && (
              <>
                <div
                  style={{
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--text-muted)',
                    padding: '2px 4px'
                  }}
                >
                  Interativo
                </div>
                {toolItems.map(renderSidebarButton)}
              </>
            )}

            {exerciseItems.length > 0 && (
              <>
                <div
                  style={{
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--text-muted)',
                    padding: toolItems.length > 0 ? '8px 4px 2px 4px' : '2px 4px'
                  }}
                >
                  Exercícios ({exerciseItems.length})
                </div>
                {exerciseItems.map(renderSidebarButton)}
              </>
            )}
          </div>
        </aside>
      )}

      {/* PAINEL PRINCIPAL À DIREITA — 1 ITEM POR VEZ */}
      <div ref={contentTopRef} style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {!sidebarOpen && (
          <div>
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                background: 'var(--card-bg)',
                border: '1px solid var(--card-border)',
                color: 'var(--text)',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              ☰ Mostrar lista ({items.length})
            </button>
          </div>
        )}

        {children}

        {/* Navegação Anterior / Próximo com volta automática ao topo */}
        {items.length > 1 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
              paddingTop: '10px',
              borderTop: '1px solid var(--card-border)'
            }}
          >
            <button
              type="button"
              disabled={!prevItem}
              onClick={() => prevItem && handleSelectItem(prevItem.id)}
              style={{
                padding: '7px 13px',
                borderRadius: '6px',
                background: 'var(--card-bg)',
                border: '1px solid var(--card-border)',
                color: prevItem ? 'var(--text)' : 'var(--text-muted)',
                opacity: prevItem ? 1 : 0.45,
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: prevItem ? 'pointer' : 'not-allowed'
              }}
            >
              ← {prevItem ? `${prevItem.badge} · ${prevItem.title}` : 'Início'}
            </button>

            <button
              type="button"
              disabled={!nextItem}
              onClick={() => nextItem && handleSelectItem(nextItem.id)}
              style={{
                padding: '7px 13px',
                borderRadius: '6px',
                background: nextItem ? 'var(--primary)' : 'var(--card-bg)',
                border: '1px solid var(--card-border)',
                color: nextItem ? '#fff' : 'var(--text-muted)',
                opacity: nextItem ? 1 : 0.45,
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: nextItem ? 'pointer' : 'not-allowed'
              }}
            >
              {nextItem ? `${nextItem.badge} · ${nextItem.title}` : 'Fim'} →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
