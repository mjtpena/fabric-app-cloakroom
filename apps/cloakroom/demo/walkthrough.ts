import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  appId: 'cloakroom',
  title: 'Cloakroom — Coat Check and Queue Staffing',
  scenes: [
    {
      id: 'step-1',
      say: ['Winter party coat checks run smoothly at seven, then collapse at eleven-thirty when sixty guests want their coats at once.'],
      run: async (h) => {
        await h.goto('/');
      },
    },
    {
      id: 'step-2',
      say: ['Cloakroom shows every held garment on four numbered brass rails, sized from the guest count and outside temperature.'],
      run: async (h) => {
      },
    },
    {
      id: 'step-3',
      say: ['Switching to the Dwell time lens highlights coats that have been on the rail longest.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Dwell time/ }));
      },
    },
    {
      id: 'step-4',
      say: ['Scrubbing the evening forecast shows predicted occupancy crossing ninety percent and raising the overflow rail alert.'],
      run: async (h) => {
        const page = h.page;
        const slider = page.getByTestId('evening-slider');
        await slider.fill('10');
        await slider.dispatchEvent('change');
      },
    },
    {
      id: 'step-5',
      say: ['Switching view-as to Attendant brings up one-tap check-in and ticket retrieval right at the foot of the rail.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radio', { name: 'Attendant' }));
      },
    },
    {
      id: 'step-6',
      say: ['The Staffing chart uses Erlang C across every fifteen-minute band, flagging the end-of-night crush where three staff are needed.'],
      run: async (h) => {
        await h.goto('/staffing');
      },
    },
    {
      id: 'step-7',
      say: ['Issuing a ticket stub assigns the next sequential number and rail automatically, and rejects any duplicate number.'],
      run: async (h) => {
        await h.goto('/ticket-stub');
      },
    },
    {
      id: 'step-8',
      say: ['At close, any remaining held items move cleanly into the Lost property checklist.'],
      run: async (h) => {
        await h.goto('/lost-property');
      },
    },
  ],
};
