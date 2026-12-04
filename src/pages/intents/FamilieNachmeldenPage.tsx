/**
 * Familie nachmelden — 4-Schritt-Wizard für den Lauftag im Vereinsheim.
 * Steps: 1) Elterndaten → 2) Einwilligung → 3) Kinder (1–5, mit Startpass-Foto und ggf. Jugendlichen-E-Mail) → 4) Prüfen & anlegen.
 * Reads: —. Writes: anmeldung_elternteil, angemeldete_kinder (mehrere, über flow.submit).
 * Composes: IntentWizardShell, Bound, Field, ListEntries, StepNav, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { differenceInYears, parseISO } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { ListEntries } from '@/components/blocks/ListEntries';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { Checkbox } from '@/components/ui/checkbox';
import { useFamilieNachmeldenFlow } from '@/lib/journey/flows/FamilieNachmelden';
import type { FamilieNachmeldenFlow } from '@/lib/journey/flows/FamilieNachmelden';
import { tx } from '@/i18n';

const MAX_KINDER = 5;

export default function FamilieNachmeldenPage() {
  const [step, setStep] = useState(1);
  const flowRef = useRef<FamilieNachmeldenFlow | null>(null);

  const emailMessage = tx('Die E-Mail-Adresse des Jugendlichen wird nur mit gesetztem Haken gespeichert.');

  const flow = useFamilieNachmeldenFlow({
    steps: {
      eltern_vorname: 1, eltern_nachname: 1, eltern_email: 1, eltern_handy: 1,
      einwilligung_datenschutz: 2,
      kind_vorname: 3, kind_nachname: 3, geburtsdatum: 3, strecke: 3, startpass_foto: 3,
      email_speichern_erlaubt: 3, kind_email: 3,
    },
    check: () => {
      const entries = flowRef.current?.lists.angemeldete_kinder.entries ?? [];
      const bad = entries.some(e => {
        const v = (e as { values?: Record<string, unknown> }).values ?? {};
        return Boolean(v.kind_email) && !v.email_speichern_erlaubt;
      });
      return bad ? emailMessage : null;
    },
  });
  flowRef.current = flow;

  const kinder = flow.forms.angemeldete_kinder;
  const list = flow.lists.angemeldete_kinder;
  const geburtsdatum = kinder.get('geburtsdatum');
  const alter = typeof geburtsdatum === 'string' && geburtsdatum
    ? differenceInYears(new Date(), parseISO(geburtsdatum))
    : null;
  const istJugendlich = alter !== null && alter >= 14;
  const emailErlaubt = Boolean(kinder.get('email_speichern_erlaubt'));

  const kinderWeiter = (): boolean | string => {
    if (list.count >= MAX_KINDER && kinder.get('kind_vorname')) {
      return tx`Es sind höchstens ${MAX_KINDER} Kinder pro Anmeldung möglich.`;
    }
    if (kinder.get('kind_email') && !emailErlaubt) return emailMessage;
    return flow.validateStep(3);
  };

  return (
    <IntentWizardShell
      title={tx('Familie nachmelden')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Elternteil und Kinder am Lauftag in einem Durchgang anmelden.'),
        needs: [tx('Kontaktdaten des Elternteils'), tx('Geburtsdaten der Kinder'), tx('Startpass-Foto, falls vorhanden')],
      }}
    >
      <WizardStep label={tx('Elternteil')} description={tx('Wer meldet die Familie an?')}>
        <div className="space-y-4">
          <Bound form={flow.forms.anmeldung_elternteil} name="eltern_vorname" />
          <Bound form={flow.forms.anmeldung_elternteil} name="eltern_nachname" />
          <Bound form={flow.forms.anmeldung_elternteil} name="eltern_email" />
          <Bound form={flow.forms.anmeldung_elternteil} name="eltern_handy" />
          <StepNav hideBack onNext={() => flow.validateStep(1)} nextStepLabel={tx('Einwilligung')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Einwilligung')} description={tx('Das Elternteil bestätigt den Datenschutz.')}>
        <div className="space-y-4">
          <Bound form={flow.forms.anmeldung_elternteil} name="einwilligung_datenschutz" />
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Kinder')} />
        </div>
      </WizardStep>

      <WizardStep
        label={tx('Kinder')}
        description={tx`Ein bis ${MAX_KINDER} Kinder erfassen — Startpass-Foto nur, falls vorhanden.`}
      >
        <div className="space-y-4">
          <ListEntries list={list}>
            <Bound form={kinder} name="kind_vorname" />
            <Bound form={kinder} name="kind_nachname" />
            <Bound form={kinder} name="geburtsdatum" />
            <Bound form={kinder} name="strecke" />
            <Bound form={kinder} name="startpass_foto" hint={tx('Optional: Foto des Startpasses')} />
            {istJugendlich && (
              <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-3">
                <Field form={kinder} name="email_speichern_erlaubt" hideLabel>
                  <label className="flex items-center gap-3 text-sm">
                    <Checkbox
                      {...kinder.checkbox('email_speichern_erlaubt')}
                      onCheckedChange={c => {
                        kinder.set('email_speichern_erlaubt', c === true);
                        if (c !== true) kinder.set('kind_email', '');
                      }}
                    />
                    <span>{tx('Eigene E-Mail-Adresse des Jugendlichen darf gespeichert werden')}</span>
                  </label>
                </Field>
                {emailErlaubt && <Bound form={kinder} name="kind_email" />}
              </div>
            )}
          </ListEntries>
          <StepNav onBack={() => setStep(2)} onNext={kinderWeiter} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Elternteil und alle Kinder werden gemeinsam angemeldet.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Startpass nachreichen'), href: '#/intents/startpass-nachreichen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
