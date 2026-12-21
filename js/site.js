(function(){
  var b=document.querySelector('.menu-btn'),m=document.getElementById('mnav');
  if(b&&m){b.addEventListener('click',function(){var o=m.classList.toggle('open');b.setAttribute('aria-expanded',o);b.textContent=o?'Close':'Menu';});}

  // Conversational chooser
  var c=document.getElementById('chooser');
  if(c){
    var ans={},log=c.querySelector('.log'),res=c.querySelector('.result');
    var q=[
      {k:'who',t:'Hi. Who are you booking for?',o:[['me','Just me'],['few','2 or 3 people'],['team','A team of 4 or more']]},
      {k:'ind',t:'Which best describes your workplace?',o:[['mine','Mining or resources'],['corp','Corporate, construction or industry'],['other','Something else']]},
      {k:'where',t:'Where would you like the training?',o:[['city','At a public course in a major city'],['site','At our site or office'],['unsure','Not sure yet']]}
    ];
    var i=0;
    function ask(){
      if(i>=q.length){return finish();}
      var s=q[i],d=document.createElement('p');d.className='bubble';d.textContent=s.t;log.appendChild(d);
      var w=document.createElement('div');w.className='choices';
      s.o.forEach(function(o){var bt=document.createElement('button');bt.type='button';bt.textContent=o[1];
        bt.onclick=function(){ans[s.k]=o[0];w.remove();var me=document.createElement('p');me.className='bubble me';me.textContent=o[1];log.appendChild(me);i++;ask();};w.appendChild(bt);});
      log.appendChild(w);
    }
    function finish(){
      var site=(ans.who==='team'&&ans.where!=='city')||ans.where==='site';
      var ind=ans.ind==='mine'?'mining':'corporate';
      var h='';
      if(site){
        h='<p class="bubble"><strong>On-site group training looks like the best fit.</strong> We bring the two-day course to your workplace anywhere in Australia, tailored to your industry. $1,495 per person, minimum 4 people.</p>'+
          '<div class="choices"><a class="btn btn-amber" href="'+c.dataset.group+'">See on-site training</a><a class="btn btn-ghost" href="'+c.dataset.contact+'">Send an enquiry</a></div>';
      }else{
        h='<p class="bubble"><strong>A public course is likely your best option.</strong> Two days, face to face, in a classroom in a major Australian city. $1,495 per person.'+(ans.who==='team'?' With 4 or more people, on-site training is also an option.':'')+'</p>'+
          '<div class="choices"><a class="btn btn-amber" href="'+c.dataset.book+'" target="_blank" rel="noopener">See public dates and book</a><a class="btn btn-ghost" href="'+c.dataset.course+'">Read the course details</a></div>';
      }
      h+='<p class="note">Useful next read: <a href="'+(ind==='mining'?c.dataset.mining:c.dataset.corporate)+'">ICAM training for '+(ind==='mining'?'mining and resources':'corporate and industry')+'</a>. <button type="button" class="linkish" id="restart">Start again</button></p>';
      res.innerHTML=h;
      document.getElementById('restart').onclick=function(){log.innerHTML='';res.innerHTML='';ans={};i=0;ask();};
    }
    ask();
  }

  // Enquiry form -> Live (a Lead, source website, emailed to info@skillready.com.au); email app only if Live can't be reached
  var f=document.getElementById('enquiry');
  if(f){f.addEventListener('submit',function(e){e.preventDefault();var d=new FormData(f),l=[];
    if(d.get('_gotcha'))return;
    var ok=document.getElementById('okmsg'),b=f.querySelector('button[type=submit]');
    function mailto(){d.forEach(function(v,k){if(v&&k!=='_gotcha')l.push(k+': '+v);});
      var subj='ICAM course enquiry'+(d.get('Company')?' – '+d.get('Company'):'');
      ok.innerHTML=ok.getAttribute('data-mail');ok.classList.add('show');
      window.location.href='mailto:info@skillready.com.au?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(l.join('\n'));}
    if(!ok.getAttribute('data-mail'))ok.setAttribute('data-mail',ok.innerHTML);
    var body={name:(d.get('Name')||'').trim(),email:(d.get('Email')||'').trim(),phone:d.get('Phone')||'',company:d.get('Company')||'',option:d.get('Option')||'',people:d.get('Participants')||'',location:d.get('Location')||'',message:d.get('Message')||'',page:location.pathname};
    b.disabled=true;b.textContent='Sending...';
    fetch('https://live.skillready.com.au/api/public/enquiry',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(body)})
      .then(function(r){if(!r.ok)throw 0;b.disabled=false;b.textContent='Send enquiry';f.reset();
        ok.innerHTML='<strong>Thanks, we\u2019ve received your enquiry.</strong> We\u2019ll be in touch soon. If it\u2019s urgent, call <a href="tel:+61436377883">0436 377 883</a>.';ok.classList.add('show');})
      .catch(function(){b.disabled=false;b.textContent='Send enquiry';mailto();});
  });}
})();
