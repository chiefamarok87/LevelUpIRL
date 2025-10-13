import heroImage from "@assets/stock_images/gamer_at_computer_de_2cfd5109.jpg";

export default function HeroSection() {
  return (
    <div className="relative h-[50vh] md:h-[60vh] overflow-hidden rounded-xl">
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Gamer balancing life and gaming"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/40" />
      </div>
      <div className="relative h-full flex flex-col items-center justify-center text-center px-4">
        <h2 className="text-4xl md:text-6xl font-bold font-display text-white mb-4">
          Level Up Your Life
        </h2>
        <p className="text-lg md:text-xl text-gray-200 max-w-2xl">
          Balance gaming with real-world achievements. Track habits, earn XP, and become the best version of yourself.
        </p>
      </div>
    </div>
  );
}
