CREATE OR REPLACE FUNCTION public.seed_demo_for(u uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  bank uuid; card uuid; upi uuid; m int;
BEGIN
  INSERT INTO accounts (user_id,name,kind,provider,balance,is_demo) VALUES (u,'HDFC Savings ••4821','bank','HDFC Bank',184250.40,true) RETURNING id INTO bank;
  INSERT INTO accounts (user_id,name,kind,provider,balance,is_demo) VALUES (u,'ICICI Amazon Pay Card ••9013','card','ICICI Bank',-23410.00,true) RETURNING id INTO card;
  INSERT INTO accounts (user_id,name,kind,provider,balance,is_demo) VALUES (u,'UPI — aahan@okhdfc','upi','Google Pay',0,true) RETURNING id INTO upi;

  FOR m IN 0..2 LOOP
    INSERT INTO transactions (user_id,account_id,occurred_at,description,amount,category,source) VALUES
      (u,bank,(date_trunc('month',current_date) - make_interval(months=>m))::date + 0,'Salary — Acme Technologies',125000,'Income','demo'),
      (u,bank,(date_trunc('month',current_date) - make_interval(months=>m))::date + 2,'Rent — NoBroker',-32000,'Housing','demo'),
      (u,upi,(date_trunc('month',current_date) - make_interval(months=>m))::date + 3,'Swiggy',-486 - m*40,'Food & Dining','demo'),
      (u,card,(date_trunc('month',current_date) - make_interval(months=>m))::date + 4,'Amazon.in',-2899 + m*300,'Shopping','demo'),
      (u,upi,(date_trunc('month',current_date) - make_interval(months=>m))::date + 5,'Uber',-342,'Transport','demo'),
      (u,card,(date_trunc('month',current_date) - make_interval(months=>m))::date + 6,'Netflix',-649,'Subscriptions','demo'),
      (u,upi,(date_trunc('month',current_date) - make_interval(months=>m))::date + 7,'BigBasket',-3120 + m*210,'Groceries','demo'),
      (u,bank,(date_trunc('month',current_date) - make_interval(months=>m))::date + 8,'BESCOM Electricity',-1840 - m*120,'Bills','demo'),
      (u,upi,(date_trunc('month',current_date) - make_interval(months=>m))::date + 9,'Zomato',-720,'Food & Dining','demo'),
      (u,card,(date_trunc('month',current_date) - make_interval(months=>m))::date + 10,'Indian Oil Petrol',-2500,'Transport','demo'),
      (u,bank,(date_trunc('month',current_date) - make_interval(months=>m))::date + 11,'Jio Fiber',-999,'Bills','demo'),
      (u,upi,(date_trunc('month',current_date) - make_interval(months=>m))::date + 12,'Apollo Pharmacy',-640 + m*90,'Health','demo'),
      (u,bank,(date_trunc('month',current_date) - make_interval(months=>m))::date + 14,'Freelance — Upwork',18000 - m*4000,'Income','demo'),
      (u,card,(date_trunc('month',current_date) - make_interval(months=>m))::date + 15,'PVR Cinemas',-980,'Entertainment','demo'),
      (u,upi,(date_trunc('month',current_date) - make_interval(months=>m))::date + 16,'Blinkit',-1150,'Groceries','demo'),
      (u,bank,(date_trunc('month',current_date) - make_interval(months=>m))::date + 18,'Zerodha SIP',-10000,'Investments','demo'),
      (u,card,(date_trunc('month',current_date) - make_interval(months=>m))::date + 20,'Myntra',-1799 - m*500,'Shopping','demo'),
      (u,upi,(date_trunc('month',current_date) - make_interval(months=>m))::date + 22,'Swiggy Instamart',-860,'Groceries','demo'),
      (u,card,(date_trunc('month',current_date) - make_interval(months=>m))::date + 24,'Spotify',-119,'Subscriptions','demo');
  END LOOP;
  DELETE FROM transactions WHERE user_id = u AND occurred_at > current_date;

  INSERT INTO budgets (user_id,category,monthly_limit) VALUES
    (u,'Food & Dining',4000),(u,'Groceries',5000),(u,'Shopping',4000),(u,'Transport',3500),(u,'Entertainment',1500),(u,'Bills',4000)
    ON CONFLICT (user_id,category) DO NOTHING;
  INSERT INTO goals (user_id,name,target,saved,deadline) VALUES
    (u,'Emergency fund',300000,182000,current_date + 180),(u,'Goa trip',60000,21500,current_date + 90),(u,'New MacBook',180000,64000,current_date + 240);
  INSERT INTO recurring (user_id,name,amount,category,cadence,next_date) VALUES
    (u,'Rent — NoBroker',32000,'Housing','monthly',(date_trunc('month',current_date) + interval '1 month')::date + 2),
    (u,'Netflix',649,'Subscriptions','monthly',(date_trunc('month',current_date) + interval '1 month')::date + 6),
    (u,'Jio Fiber',999,'Bills','monthly',current_date + 3),
    (u,'Zerodha SIP',10000,'Investments','monthly',current_date + 5),
    (u,'Spotify',119,'Subscriptions','monthly',current_date + 1),
    (u,'Car insurance',14200,'Bills','yearly',current_date + 41);
END $$;

REVOKE EXECUTE ON FUNCTION public.seed_demo_for(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.seed_demo_data()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.seed_demo_for(NEW.id); RETURN NEW; END $$;
COMMENT ON FUNCTION public.seed_demo_data() IS 'Seeds sample data for each new user';

DROP TRIGGER IF EXISTS on_auth_user_created_seed ON auth.users;
CREATE TRIGGER on_auth_user_created_seed AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.seed_demo_data();

-- Backfill sample data for existing users who have no demo accounts yet
SELECT public.seed_demo_for(id) FROM auth.users u WHERE NOT EXISTS (SELECT 1 FROM public.accounts a WHERE a.user_id = u.id AND a.is_demo);