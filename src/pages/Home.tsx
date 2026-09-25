import { Intro } from '@/sections/Intro/Intro';
import { SelectedWork } from '@/sections/SelectedWork/SelectedWork';
import { Reel } from '@/sections/Reel/Reel';
import { Services } from '@/sections/Services/Services';
import { About } from '@/sections/About/About';
import { ContactBlock } from '@/sections/ContactBlock/ContactBlock';

/** The single-page home. Section order is the page order. */
export function Home() {
  return (
    <>
      <Intro />
      <SelectedWork />
      <Reel />
      <Services />
      <About />
      <ContactBlock />
    </>
  );
}
